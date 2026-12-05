# Chalk fit for satellite computation + fastest free satellite-data access (MomenTUM SF, Dec 5-6 2026)

All Chalk material below comes from docs.chalk.ai Markdown pages, fetched raw on 2026-12-05. Code blocks are verbatim from the docs unless marked "ADAPTED". Raw copies are in the session scratchpad and are not needed for the report.

## Q1. Which Chalk primitive fits which satellite workload?

### Takeaway
Chalk Compute (`chalkcompute`) has three primitives: Sandbox (a single ephemeral task you drive with `exec`), Function (a deployed Python callable with queue, fan-out, batching and GPU) and ScalingGroup (an autoscaled HTTP service, GPU optional). On top of these sit Workflows (multi-step jobs), Model Training (`@chalkcompute.training`, which needs a Chalk Dataset) and the classic feature store (`@features` plus `@online` resolvers, queried with `ChalkClient().query`). Deployed Functions are registered in the Chalk Catalog, and resolvers and SQL can call them through `F.catalog_call("function.<name>", ...)` or `functions.<name>(...)`. That catalog link is the strongest "Chalk does real work" story: a feature resolved online runs a GPU function over satellite pixels.

### Cited Findings
- Three shapes: Sandbox is "an isolated environment for a single ephemeral task, torn down when the task finishes". ScalingGroup is "a replicated, HTTP-fronted service that stays running and autoscales". Function is "a Python callable, deployed once and invoked remotely". All three share images, CPU, memory, GPU, env, secrets and volumes. — [Compute overview](https://docs.chalk.ai/docs/compute/overview.md)
- A Function is deployed onto a Scaling Group and registered in the Chalk Catalog. That makes it reachable from "the feature engine, including Chalk SQL, resolvers, the query server, and Chalk DataFrames (`chalkdf`) via `F.catalog_call()`". Functions add async/streaming calls, nested calls, retries, concurrency caps, rate limits and request-queue-driven autoscaling. — [Functions overview](https://docs.chalk.ai/docs/compute/functions.md)
- "Functions have no HTTP or REST route, and the Python SDK is the only published client for calling them." From another language, use a resolver (query features with a Chalk client) or a scaling group with `authenticated=True`. — [Functions overview](https://docs.chalk.ai/docs/compute/functions.md)
- Fan-out: `handles = [classify.defer(text) for text in texts]` then `results = chalkcompute.gather(handles)`, with an optional `timeout=30.0`. "Each deferred call is still subject to the function's own" concurrency and rate limits. — [Calling and fan-out](https://docs.chalk.ai/docs/functions/calling-and-fan-out.md)
- **Concurrency defaults to 1 per function**: "When `concurrency` is not specified, the function queue consumer applies a default of `max_concurrent=1` per function, so calls to a single function are serialized. Set `concurrency=N` explicitly to allow parallel execution." — [Rate and concurrency limits](https://docs.chalk.ai/docs/functions/rate-and-concurrency-limits.md)
- Batching for GPU inference: `max_buffer_duration` (default 1000 ms) and `max_batching_size` (default 10). The handler receives lists or a pyarrow table. — [Batching](https://docs.chalk.ai/docs/functions/batching.md)
- ScalingGroup: "autoscaling between configurable min and max replica counts, driven by CPU or GPU utilization or by schedules", with scale to zero. It is exposed over HTTPS through an HTTPRoute and suits "ML inference servers, internal APIs, agent backends". — [Scaling groups](https://docs.chalk.ai/docs/compute/scaling-groups.md)
- Sandbox guidance: use it for "a one-off data backfill" and similar single workloads. "A long-lived agent session that you drive through a web UI belongs in a scaling group." Sandboxes can run for hours or days. — [Sandbox](https://docs.chalk.ai/docs/compute/sandbox.md)
- Workflows: "an async Python function that calls tasks and combines their results … preparing data, running inference, and writing results". Each task can have its own image, and workers scale from zero. It needs "an environment with a workflow orchestrator enabled". — [Workflows](https://docs.chalk.ai/docs/compute/workflows.md)
- Model Training: the `@chalkcompute.training(data=..., gpu=..., image=...)` `data` parameter "is required": "Name of an existing Dataset … `run_training()` … does not create the Dataset". The Training runs page "is available when compute is enabled for your environment". — [Model training](https://docs.chalk.ai/docs/model_training.md)
- The Chalk examples repo has no geospatial example. Its top-level dirs are 01_features…16_gaming, call_recordings, compute (only `compute/hello`), credit, ecommerce, fraud, full_examples (batch_ml, dynamic_pricing, fraud_transactions_with_llm, image_processing, sagemaker), github, marketing, marketplace, predictive_maintenance, tutorials, unstructured_data. `full_examples/image_processing` scrapes images and flags them "by an image model hosted on a SageMaker endpoint". `15_pytorch` trains an MNIST CNN from an offline-query dataset (`ds.create_torch_map_dataset()`). — [chalk-ai/examples](https://github.com/chalk-ai/examples), [image_processing README](https://github.com/chalk-ai/examples/tree/main/full_examples/image_processing), [15_pytorch README](https://github.com/chalk-ai/examples/tree/main/15_pytorch)

### Workload → Chalk primitive table

| Workload | Best primitive | Why / key knobs |
|---|---|---|
| (a) Batch-process many S2/S1 tiles in parallel | **Function** with `.defer()` + `chalkcompute.gather()`, `concurrency=N` (default is 1!) and `cpu`/`memory`. Alternative: **Workflow** (prepare → infer → write) | Queue-backed, retries, autoscaling. One call per tile/chip. Write results to a Volume or return them. |
| (b) Pretrained geospatial model on GPU | **Function** with `gpu="nvidia-l4"` (or whichever type is allowed), batching, and a `volumes=[("model-cache","/models")]` weight cache | Catalog-registered, so resolvers and SQL can call it. A **host-class Sandbox** with GPU is fine for interactive exploration (`exec`). |
| (c) Fine-tune a small model (e.g. linear head on Prithvi/Clay embeddings) | **GPU Sandbox** (host class, `exec`) or a GPU **Function**. `@chalkcompute.training` only if you can create a Chalk Dataset (`ChalkClient().create_dataset(...)` / offline query) | `training` needs an existing Dataset, which needs an offline store. Risky on a fresh serverless env. |
| (d) Inference endpoint behind demo web UI | **ScalingGroup** (FastAPI/Flask image, `port`, `min_replicas=1`, `readiness_probe`, `authenticated=True`, `gpu=...`), or have the UI call `ChalkClient().query` on features | ScalingGroup gives `web_url` over HTTPS. Note that `authenticated=True` means the browser needs a Chalk token, so proxy it from your backend. |
| (e) Per-location features ("ships in port", "plume rate") queried online | `@features` class + `@online` resolver. The resolver (or a feature expression) calls the deployed GPU Function via `F.catalog_call("function.<name>", ...)` | This is the clearest Chalk showcase: `ChalkClient().query(input={Port.id: "oakland"}, output=[Port.ship_count])` triggers resolver → GPU function → STAC fetch. |

### Inferences
- The strongest Chalk-native architecture, in three tiers: 1) GPU Function `detect(bbox, date)` fetches COG windows from STAC and runs the model. 2) A feature class keyed by location/AOI, with an `@online` resolver that calls the function, cached with `staleness` (e.g. `"1h"`). 3) A demo UI calling `ChalkClient().query` through a thin backend. Optionally, a Workflow or Function fan-out precomputes a grid of AOIs offline.
- Whether an `@online` Python resolver can call `chalkcompute.RemoteFunction.from_name(...).remote(...)` directly from inside the resolver pod is not documented. The documented path is `F.catalog_call` in a static resolver / chalkdf expression. Verify on site, and keep the fallback of a resolver that `http_post`s to a ScalingGroup.

### Gaps
- No doc example of an `@online` (non-static) resolver calling `F.catalog_call`. The documented example uses `@offline(static=True)` with `chalkdf.DataFrame.scan(...).project({... F.catalog_call(...)})` ([calling-from-a-dataframe](https://docs.chalk.ai/docs/functions/calling-from-a-dataframe.md)).
- I did not read a per-function max execution time for Functions on the pages fetched.

## Q2. Minimal code patterns (verbatim from docs, exact imports)

### Takeaway
Everything compute-side imports from `chalkcompute` (`Image`, `Sandbox`, `ScalingGroup`, `Secret`, `Volume`, `VolumeMount`, `ComputeClass`, `NetworkPolicy`, `ReadinessProbe`, `StartupProbe`, `RemoteFunction`, `gather`, `ConcurrencyPolicy`, `RestartPolicy`). Feature-store pieces import from `chalk.features` (`features`, `online`), `chalk` (`offline`, `_`), `chalk.functions as F` and `chalk.client` (`ChalkClient`). Training helpers come from `chalk.ml.chalk_train`.

### Cited Findings
- **GPU Function** — [Configuring functions](https://docs.chalk.ai/docs/functions/configuring-functions.md):
```py
import chalkcompute

@chalkcompute.function(
    image=chalkcompute.Image.base("python:3.12-slim").run_commands(
        "pip install sentence-transformers",
    ),
    cpu="2",
    memory="4Gi",
    gpu="nvidia-l4",
    secrets=[chalkcompute.Secret.from_chalk_env("HF_TOKEN")],
    max_batching_size=25,
    max_buffer_duration=2000,
    retries=3,
)
def embed(texts: list[str]) -> list[list[float]]:
    from sentence_transformers import SentenceTransformer
    model = SentenceTransformer("all-MiniLM-L6-v2")
    return model.encode(texts).tolist()
```
  Volumes for weight caching: `@chalkcompute.function(volumes=[("model-cache", "/models")], gpu="nvidia-l4")`. "Volumes persist across invocations." Deploy and call: run the file (`uv run python deploy.py`); `add.remote(3, 5)`; `chalkcompute.RemoteFunction.from_name("add").remote(3, 5)`. Ship local helper modules with `Image.debian_slim().add_local_python_source("helpers")`. — [Defining a function](https://docs.chalk.ai/docs/functions/defining-a-function.md)
- **Concurrency for fan-out** — [Rate/concurrency limits](https://docs.chalk.ai/docs/functions/rate-and-concurrency-limits.md):
```py
gpu_pool = chalkcompute.ConcurrencyPolicy(max_concurrent=4, key="gpu-pool")

@chalkcompute.function(concurrency=gpu_pool, gpu="nvidia-l4")
def embed(text: str) -> list[float]: ...
```
- **Sandbox with custom image** — [Sandbox quick start](https://docs.chalk.ai/docs/sandboxes/quick-start.md) (verbatim). The geo variant is ADAPTED below:
```py
import chalkcompute

if __name__ == "__main__":
    image = (
        chalkcompute.Image.debian_slim("3.12")
        .pip_install(["requests"])
        .add_local_file("./script.py", "/app/script.py")
        .workdir("/app")
    )

    sandbox = chalkcompute.Sandbox(
        image=image,
        name="hello-sandbox",
        cpu="1",
        memory="2Gi",
    ).run()

    result = sandbox.exec("python", "/app/script.py")
    print(result.stdout_text)

    sandbox.terminate()
```
  ADAPTED for geo: `Image.debian_slim("3.12").pip_install(["rasterio", "pystac-client", "planetary-computer", "torch", "numpy"])`. For GPU work, the docs recommend `Image.base("nvcr.io/nvidia/pytorch:24.01-py3").pip_install([...])`, because "Installing CUDA from scratch during an image build is slow" ([Images](https://docs.chalk.ai/docs/compute/images.md)). Image builders available: `pip_install`, `pip_install_from_requirements("requirements.txt")`, `run_commands(...)`, `dockerfile_commands([...])`, `add_local_file`, `add_local_dir`, `env({...})`, `entrypoint([...])`, `Image.from_dockerfile(path)` ([Images](https://docs.chalk.ai/docs/compute/images.md)).
- **GPU sandbox** — [Resources and GPUs](https://docs.chalk.ai/docs/workload-settings/resources-and-gpus.md):
```py
from chalkcompute import ComputeClass, Image, Sandbox

sandbox = Sandbox(
    image="nvcr.io/nvidia/pytorch:24.01-py3",
    gpu="nvidia-l4",
    cpu="8",
    memory="64Gi",
    compute_class=ComputeClass.K8S,
).run()
```
  "A `k8s` sandbox does not support `exec`, so pass its workload as `entrypoint`… To run commands in a GPU sandbox with `exec`, use the `host` compute class." ([same page](https://docs.chalk.ai/docs/workload-settings/resources-and-gpus.md))
- **Scaling Group serving HTTP (GPU)** — [GPU tutorial](https://docs.chalk.ai/docs/scaling-groups/gpu-tutorial.md):
```py
import chalkcompute

# A GPU type your environment has. See "Before you start."
GPU_TYPE = "nvidia-tesla-t4"

group = chalkcompute.ScalingGroup(
    name="tutorial-llm",
    image="vllm/vllm-openai:latest",
    gpu=f"{GPU_TYPE}:1",
    # On Chalk Serverless, uncomment the next line.
    # compute_class=chalkcompute.ComputeClass.HOST,
    cpu="4",
    memory="16Gi",
    port=8000,
    entrypoint=[
        "vllm", "serve", "Qwen/Qwen2.5-0.5B-Instruct",
        "--port", "8000",
        "--max-model-len", "4096",
        "--dtype", "half",
    ],
    readiness_probe=chalkcompute.ReadinessProbe.http("/health"),
    authenticated=True,
    min_replicas=1,
    max_replicas=1,
)
group.deploy(ready_timeout=1800.0)
print(group.web_url)
```
  Call it with `chalkcompute.ScalingGroup.from_name("tutorial-llm").call("/v1/chat/completions", json={...}, timeout=120.0)` and clean up with `.delete()`. The doc reports a deploy time of "between three and eight minutes" on a T4. Flask quick start: `Image.debian_slim("3.12").pip_install(["flask"]).add_local_file("./app.py", "/app/app.py").entrypoint(["python", "/app/app.py"])`, then `ScalingGroup(image=img, name="hello-api", port=8080, min_replicas=1, max_replicas=3, startup_probe=chalkcompute.StartupProbe.http("/health")).deploy()`. — [Scaling groups](https://docs.chalk.ai/docs/compute/scaling-groups.md)
- **Feature class + resolver** — [Python resolvers](https://docs.chalk.ai/docs/python-resolvers.md):
```py
from chalk.features import features, online

@features
class User:
    id: str
    email: str
    email_domain: str

@online
def get_domain(email: User.email) -> User.email_domain:
    # type(email) == str
    return email.split('@')[1].lower()
```
  `@online` accepts `timeout`, `resource_hint`, `resource_group` ("allowing model inference to be run in a separate environment, such as on a GPU-enabled node"), `max_batch_size` and others ([Resolvers API](https://docs.chalk.ai/api-docs/resolvers.md)). Query it with:
```python
from chalk.client import ChalkClient
result = ChalkClient().query(
    input={
        User.name: "Katherine Johnson"
    },
    output=[User.fico_score],
    staleness={User.fico_score: "10m"},
)
result.get_feature_value(User.fico_score)
```
  ([ChalkClient API](https://docs.chalk.ai/api-docs/client-chalkclient.md)). A bulk variant also exists: `ChalkClient.query_bulk(input, output, ...)`.
- **Resolver calling a deployed Function** (static/offline) — [Calling from a DataFrame](https://docs.chalk.ai/docs/functions/calling-from-a-dataframe.md):
```py
import chalkdf
import pyarrow as pa
from chalk import offline
from chalk.features import DataFrame, features, _
import chalk.functions as F

@features
class Transaction:
    id: int
    memo: str
    entities: str

@offline(static=True)
def ingest_transaction_entities() -> DataFrame[
    Transaction.id,
    Transaction.memo,
    Transaction.entities,
]:
    memos = chalkdf.DataFrame.scan(["transactions.parquet"])
    return memos.project({
        "transaction.id": _.id,
        "transaction.memo": _.memo,
        "transaction.entities": F.catalog_call(
            "function.extract_entities", _.memo, output_type=pa.string(),
        ),
    })
```
  SQL form: `SELECT functions.extract_entities(memo) AS entities FROM transactions`, with `with_policies(..., concurrency => {'max_concurrent': 25})` ([Functions overview](https://docs.chalk.ai/docs/compute/functions.md)).
- **Training** — [Model training](https://docs.chalk.ai/docs/model_training.md): `pip install --upgrade chalkcompute 'chalkpy[runtime,training]'`; `from chalk.ml.chalk_train import checkpoint, log_metrics`; `@chalkcompute.training(data="sms_spam_v3", cpu="8", memory="32Gi", gpu="nvidia-a10g", image=..., max_retries=2)`; `run = train_spam.run_training(config=...)`; `run.wait()`; `train_spam.local(config=...)` runs it in-process.
- **Workflow** — [Workflows](https://docs.chalk.ai/docs/compute/workflows.md): `from chalk.workflows import task, workflow`; `@task` (sync/async) and `@workflow async def ...`; `chalkcompute.deploy_workflow_worker(name="wf-score-batch")`; submit with `ChalkClient().trigger_workflow("score_batch", {...}, task_queue="chalkcompute-workflows.wf-score-batch", wait=False)`.

### Inferences
- The GPU Function pattern maps directly to "run Prithvi/TerraMind/Clay on chips". Pass `(bbox, datetime)` or a COG href, fetch the window inside the function with rasterio, and return a small result (counts, scores, embedding). Return small JSON, not rasters.

### Gaps
- No verbatim doc snippet shows a Python `@online` resolver whose body calls `chalkcompute`. Treat it as to be verified.

## Q3. How to check available GPU types / quotas

### Takeaway
GPU availability is environment-specific. The documented way to see limits on Chalk Serverless is the dashboard (**Settings > Quotas**). The CLI has `chalk usage ...` (billing/usage) and `chalk infra describe/stats` commands, but none is documented as listing GPU types. On Serverless, GPU workloads need `compute_class=ComputeClass.HOST` and a named GPU type.

### Cited Findings
- Valid `gpu` strings: `nvidia-tesla-t4`, `nvidia-a10g`, `nvidia-l4`, `nvidia-l40s`, `nvidia-tesla-v100`, `nvidia-tesla-a100`, `nvidia-a100-80gb`, `nvidia-h100-80gb`, `nvidia-h100-mega-80gb`, `nvidia-h200-141gb`, `nvidia-rtx-pro-6000`, `nvidia-b200`. The format is `type:count`, `type` or `count`. "Which types you can schedule depends on the GPU node pools configured in your cluster." — [Resources and GPUs](https://docs.chalk.ai/docs/workload-settings/resources-and-gpus.md)
- Serverless quotas: "open **Settings** > **Quotas** in the dashboard". The page lists CPU, Memory, "GPUs (all families)", Concurrent sandboxes, Concurrent scaling groups, Functions, Model deployments and Concurrent notebook runtimes. "If the page lists **Other GPU types** with a limit of 0, workloads can use only the GPU types listed on the page, and each GPU request must name a GPU type." Exceeding a quota rejects the request with an error naming the quota. — [Chalk Serverless](https://docs.chalk.ai/docs/serverless.md)
- When capacity is short: scaling groups "Wait until capacity is available". Host sandboxes "Fail immediately. If Chalk is bringing more capacity online, the sandbox waits up to 5 minutes." k8s sandboxes "Wait up to about 5 minutes, then fail". — [Chalk Serverless](https://docs.chalk.ai/docs/serverless.md)
- "In a Chalk Serverless environment, the group runs on the `host` compute class, which needs a named GPU type. Contact Chalk support for the GPU types your environment has." — [GPU tutorial](https://docs.chalk.ai/docs/scaling-groups/gpu-tutorial.md)
- CLI groups that exist: `chalk usage export|chart|facets|instances|rates|bundles|resource-group pods`, `chalk usage audit pod|node`, `chalk infra describe|stats ...`, `chalk sandbox create|exec|list|...`, `chalk function list|call|...`, `chalk scaling-group create|list|...`, `chalk volume create|ls|cp|...`, `chalk environment <id>`, `chalk compute image warm --image <hash>`. — [CLI reference](https://docs.chalk.ai/cli.md), [Images](https://docs.chalk.ai/docs/compute/images.md)
- Billing (Serverless): GPUs per GPU-second, CPU/mem per second, volumes per GiB-month, "Network egress: billed per GiB". "Each replica of a scaling group is billed while it exists." — [Chalk Serverless](https://docs.chalk.ai/docs/serverless.md)

### Inferences
- First thing on site: open Settings > Quotas for `Default/momentum-sf`, read the named GPU types and limits, and ask Chalk staff which `gpu=` string to use. Then run a 1-minute smoke test: a host-class GPU sandbox running `nvidia-smi`.
- `chalk usage rates` / `chalk usage instances` may reveal GPU SKUs. This is not documented as a GPU-availability check.

### Gaps
- Whether the hackathon env is Serverless or self-hosted, and its GPU types and counts, are unknown. The docs say self-signup envs are Serverless ([Sandbox quick start](https://docs.chalk.ai/docs/sandboxes/quick-start.md)).

## Q4. Limitations: egress, storage/volumes, runtime, image build

### Takeaway
Host-class sandboxes have open internet egress by default, so STAC/COG fetching works. Storage covers a 25 GiB root FS, an in-memory `/tmp` that counts against RAM, empty-dir scratch (2 GiB by default, configurable) and persistent named Volumes. Sandboxes have no maximum lifetime. Image builds are content-addressed and cached, and large GPU images cold-pull in 30–60 s.

### Cited Findings
- "A sandbox on the default `host` compute class allows outbound network access by default. To restrict access, pass a `NetworkPolicy`…" "A sandbox on `k8s` has the network access of the cluster it runs on." — [Sandbox networking](https://docs.chalk.ai/docs/sandboxes/networking.md)
- No direct sandbox-to-sandbox networking. "share it through a mounted Volume or an external service". — [Sandbox networking](https://docs.chalk.ai/docs/sandboxes/networking.md)
- "Each sandbox's writable root filesystem is limited to 25GiB by default". On host class, "`/tmp` is an in-memory filesystem. Files you write there count toward the sandbox's memory limit". Empty-dir scratch "holds up to 2GiB by default", configurable with `VolumeMount("scratch","/tmp", type=chalkcompute.VolumeMountType.EMPTY_DIR, size_limit="10Gi")`. — [Configuring sandboxes](https://docs.chalk.ai/docs/sandboxes/configuring-sandboxes.md)
- Volumes: `vol = chalkcompute.Volume("training-data")`; `vol.put_file("inputs/example.txt", b"hello\n")`; mount with `volumes=[("training-data", "/data")]`. CLI: `chalk volume create`, `chalk volume cp --recursive`. Scaling groups mount with `--volume=chalk://llama3-weights=/models/llama3`. — [Configuring sandboxes](https://docs.chalk.ai/docs/sandboxes/configuring-sandboxes.md), [Scaling groups](https://docs.chalk.ai/docs/compute/scaling-groups.md)
- Runtime: `lifetime` is a protobuf duration string (`"3600s"`, not `"1h"`). "There is no maximum value." An expired lifetime stops the sandbox "without draining in-flight work". Use `restart_policy=RestartPolicy.ALWAYS` plus a Volume for preemption. — [Lifecycle](https://docs.chalk.ai/docs/sandboxes/lifecycle.md), [Long-running sandboxes](https://docs.chalk.ai/docs/sandboxes/long-running-sandboxes.md)
- Resources: CPU must be `250m`, `500m` or a power of two. Memory is at least 2Gi per core. The default is 250m/512Mi. A sandbox must fit on one host. "Each GPU host pool host provides one GPU." — [Resources and GPUs](https://docs.chalk.ai/docs/workload-settings/resources-and-gpus.md)
- Images: content-addressed cache. "Rebuilds after a minor dependency change typically complete in seconds". Cold pull of "multi-GB GPU images … may take 30–60 seconds". "Common base images (`debian_slim`, popular NVIDIA containers) are pre-warmed". Pre-warm with `chalk compute image warm --image <image-hash>`. — [Images](https://docs.chalk.ai/docs/compute/images.md)
- Serverless: no VPC peering or PrivateLink, and connections come from fixed outbound IPs. Host pools are not configurable, and "GPU types: Limited to the GPU types available on serverless clusters". — [Chalk Serverless](https://docs.chalk.ai/docs/serverless.md)
- Model training needs an existing Dataset, and Serverless requires you to provide the offline store ("Serverless deployments use an offline store that you host"). — [Model training](https://docs.chalk.ai/docs/model_training.md), [Chalk Serverless](https://docs.chalk.ai/docs/serverless.md)

### Inferences
- Egress for Functions and ScalingGroups is not explicitly documented on the pages read, but the docs' own examples download HF models at runtime (vLLM, SentenceTransformer), which implies internet egress works there too.
- Avoid `@chalkcompute.training` unless the env already has an offline store and datasets. Fine-tune inside a GPU sandbox or function instead, and save weights to a Volume.

### Gaps
- Function per-call timeout or max runtime, and egress bandwidth from Chalk serverless to Azure/AWS buckets: not documented in the pages read.
- Whether the hackathon env has the "workflow orchestrator enabled" and "compute enabled" for Training runs: unknown.

## Q5. Free satellite-data access paths usable tonight (no approvals)

### Takeaway
Zero-signup, fastest options: **Microsoft Planetary Computer STAC** (anonymous SAS signing) for S1-RTC, S2-L2A, Landsat, NAIP, and similar. **Element84 Earth Search** on AWS for S2 L2A/L1C COGs, Landsat and NAIP (S1 GRD there is requester-pays). **NOAA GOES-19/18** via `--no-sign-request` S3. **AlphaEarth embeddings** on Source Cooperative (CC-BY 4.0, no AWS account). Minutes-long signups: **CDSE** (free account, S3/openEO/Sentinel Hub quotas), **NASA Earthdata Login** (TROPOMI CH4 at GES DISC), **Global Fishing Watch** (instant token, non-commercial). **Earth Engine** needs a Cloud project registered for noncommercial use, which works but adds friction.

### Cited Findings
- Planetary Computer: "anyone can get a token from the Data Authentication API, without being a registered user". Tokens are issued per collection via `/api/sas/v1/token/{collection}`. `planetary_computer.sign` / `sign_inplace` signs items, and unsigned access gives 404. Planetary Computer Pro (GeoCatalog) is a separate authenticated product. — [MPC SAS docs](https://planetarycomputer.microsoft.com/docs/concepts/sas), [MPC reading STAC](https://planetarycomputer.microsoft.com/docs/quickstarts/reading-stac), [Azure PC Pro SAS](https://learn.microsoft.com/en-us/azure/planetary-computer/get-collection-sas-token)
- Earth Search v1 (`https://earth-search.aws.element84.com/v1`) collections: `sentinel-2-l2a`, `sentinel-2-c1-l2a`, `sentinel-2-l1c`, `sentinel-2-pre-c1-l2a`, `landsat-c2-l2`, `naip`, `cop-dem-glo-30`, `cop-dem-glo-90`, `sentinel-1-grd`. Only `sentinel-1-grd` is marked `storage:requester_pays: true`. — [Earth Search collections endpoint](https://earth-search.aws.element84.com/v1/collections)
- GOES: `aws s3 ls --no-sign-request s3://noaa-goes19/`. GOES-19 became operational GOES-East on April 4, 2025, and GOES-18 is GOES-West. — [AWS GOES](https://aws.amazon.com/jp/public-datasets/goes), [Registry](https://registry.opendata.aws/noaa-goes/), [NOAA STAR](https://www.star.nesdis.noaa.gov/atmospheric-composition-training/satellite_data.php)
- VIIRS L2 is on NODD S3. The SNPP bucket is `noaa-nesdis-snpp-pds`. The NOAA-20/21 bucket names were not confirmed. — [NOAA STAR](https://www.star.nesdis.noaa.gov/atmospheric-composition-training/satellite_data.php), [AWS JPSS listing](https://aws.amazon.com/marketplace/pp/prodview-oegf45s5ylawi)
- CDSE General user quotas: S3 2000 req/min, 4 concurrent connections, 20 MB/s per connection, 12 TB per 30 days. Sentinel Hub: 10,000 requests/month, 10,000 PU/month, 300 PU/min. Direct HTTP COG access: 50,000 requests/month. openEO: 10,000 credits/month (labelled a "temporary boost"), 2 concurrent jobs. — [CDSE Quotas](https://documentation.dataspace.copernicus.eu/Quotas.html), [openEO credits](https://documentation.dataspace.copernicus.eu/APIs/openEO/credit_usage.html)
- Earth Engine: noncommercial use needs a Cloud project plus an eligibility questionnaire. Starting Sept 26, 2025, all noncommercial projects must have completed it. From April 27, 2026, noncommercial projects get a monthly quota of EECU with Community/Contributor/Partner tiers. — [EE access](https://developers.google.com/earth-engine/guides/access), [EE noncommercial tiers](https://developers.google.com/earth-engine/guides/noncommercial_tiers)
- Global Fishing Watch: free for non-commercial use. Register, then create a token at globalfishingwatch.org/our-apis/tokens. Tokens are issued instantly, do not expire, and are sent as a Bearer token. Attribution is required. — [GFW FAQ](https://globalfishingwatch.org/faqs/most-of-our-apis-are-available-to-anyone-to-use-for-non-commercial/), [GFW auth](https://globalfishingwatch.org/our-apis/documentation/docs/authentication), [GFW rate limits](https://globalfishingwatch.org/our-apis/documentation/docs/license-rate-limits)
- TROPOMI CH4 at GES DISC: `S5P_L2__CH4____HiR` (V2, ~5.5x7 km), an NRT variant `S5P_L2__CH4____HiR_NRT`, and V1 `S5P_L2__CH4___`. Download requires Earthdata Login. Direct HTTPS: `tropomi.gesdisc.eosdis.nasa.gov/data/S5P_TROPOMI_Level2/`. — [NASA TROPOMI access](https://www.earthdata.nasa.gov/data/instruments/tropomi/data-access-tools), [data.nasa.gov CH4 HiR](https://data.nasa.gov/dataset/sentinel-5p-tropomi-methane-ch4-1-orbit-l2-5-5km-x-7km-v2-s5p-l2-ch4-hir-at-ges-disc-37bf9), [NRT](https://www.earthdata.nasa.gov/data/catalog/ges-disc-s5p-l2-ch4-hir-nrt-3)
- AlphaEarth / Google Satellite Embedding V1: on Source Cooperative/AWS as COGs, CC-BY 4.0, "No AWS account required", docs at source.coop/tge-labs/aef. Coverage conflicts between sources: AWS/Source Cooperative lists 2018–2024, while Google's GCS copy lists 2017–2025. — [AWS registry aef-source](https://registry.opendata.aws/aef-source/), [Google AEF on GCS](https://developers.google.com/earth-engine/guides/aef_on_gcs_readme), [DeepMind blog](https://deepmind.google/blog/alphaearth-foundations-helps-map-our-planet-in-unprecedented-detail/)

### Inferences
- Fastest path to pixels inside Chalk is `pystac-client` + `planetary-computer` (or Earth Search) + `rasterio`/`odc-stac`, using windowed COG reads. No keys are needed, so there is nothing to put into Chalk secrets except the GFW, Earthdata or CDSE tokens (`Secret.from_chalk_env`).
- Throughput estimate (inference, no benchmark found): a windowed read of a 512x512 chip from a 10 m S2 COG touches only a few internal tiles per band, typically roughly 0.2–1 s per band per chip on a cloud VM. So 100 tiles x ~4–6 bands is minutes on one CPU worker. With Chalk Function fan-out (`concurrency=16+`) it should be well under a few minutes. A full S2 tile (~110 km, ~1 GB for all bands) per item is far slower, so always window to the AOI. MPC (Azure West Europe) and Earth Search (AWS us-west-2) add cross-cloud latency from wherever Chalk runs.

### Gaps
- No reliable published benchmark for "100 S2 tiles via COG range reads" was found.
- Current Planetary Computer service status in Dec 2026 was not confirmed beyond the live docs (the MPC Hub was retired earlier; the STAC/SAS APIs are documented as active).
- NOAA-20/21 VIIRS bucket names and Sentinel-1 RTC availability on MPC were not re-verified in this session.

## Q6. Open-weight geospatial foundation models runnable on one GPU

### Takeaway
All four candidates have permissive open weights. Prithvi-EO-2.0 (Apache-2.0; 300M/600M/tiny variants), TerraMind 1.0 (Apache-2.0; S2L2A/S2L1C/S1GRD/S1RTC/DEM/RGB, loaded via TerraTorch), Clay (Apache-2.0 weights) and Galileo (MIT; nano and larger on HF). All fit on a single L4/A10G for inference. AlphaEarth is embeddings-only (no public model weights) but ready to use as CC-BY 4.0 COGs.

### Cited Findings
- Prithvi-EO-2.0: `license: apache-2.0`. Variants are 300M, 600M (with and without TL = temporal+location embeddings) and a tiny (~5M) TL model. — [HF Prithvi-EO-2.0-300M](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-300M), [HF 600M](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-600M), [IBM blog](https://research.ibm.com/blog/prithvi2-geospatial), [paper](https://arxiv.org/abs/2412.02732)
- TerraMind 1.0 base: Apache-2.0. Modalities S2L2A, S2L1C, S1GRD, S1RTC, DEM, RGB. Load with `from terratorch import BACKBONE_REGISTRY` and `BACKBONE_REGISTRY.build('terramind_v1_base', pretrained=True, modalities=['S2L2A', 'S1GRD'])`. Variants `terramind_v1_base_tim` and `terramind_v1_base_generate` also exist. — [HF TerraMind-1.0-base](https://huggingface.co/ibm-esa-geospatial/TerraMind-1.0-base)
- Clay: weights and code are Apache-2.0, docs CC-BY, embeddings ODC-BY. It is a ViT MAE. Parameter count not stated on the pages read. — [HF made-with-clay/Clay](https://huggingface.co/made-with-clay/Clay), [Clay docs](https://clay-foundation.github.io/model/index.html)
- Galileo: MIT license. Nano weights are in the repo (`data/models/nano`) and other sizes are on HF (`hf download nasaharvest/galileo --include "models/**" --local-dir data`). Multi-modal (S2, S1 and more) space-time inputs. — [GitHub nasaharvest/galileo](https://github.com/nasaharvest/galileo)

### Inferences
- The best-supported toolkit for fast fine-tuning is TerraTorch (IBM), which covers both Prithvi and TerraMind. On one L4 (24 GB), inference for 300M-class ViTs on 224x224 chips is fast, and a linear/UNet head fine-tune on a few hundred chips is feasible within an hour.
- For a 15-hour hackathon, "embeddings + light head" (AlphaEarth COGs, or Clay/Prithvi embeddings computed on GPU in Chalk) is lower risk than full fine-tuning.

### Gaps
- Parameter counts for Clay v1.5, TerraMind sizes (tiny/small/large) and Galileo base were not confirmed from primary pages in this session.

## Risks / unknowns to verify on site (first 30 min)
1. GPU types and quota in `Default/momentum-sf`: check Settings > Quotas, then smoke-test a host-class GPU sandbox with `nvidia-smi`. Is the env Serverless (needs `compute_class=HOST` plus a named GPU)?
2. Function concurrency defaults to 1. Set `concurrency=` explicitly, or fan-out silently serializes.
3. Whether the `chalkcompute` version installed by `chalk init` matches the docs (training example pins `chalkcompute==2.13.8`, `chalkpy[runtime,training]==2.165.0`).
4. Whether an `@online` resolver can call a deployed Function (`F.catalog_call`) at online-query latency. Fallback: the resolver calls the ScalingGroup URL via HTTP.
5. Offline store, Datasets and the workflow orchestrator may not be enabled, which would block `@chalkcompute.training` and Workflows.
6. GPU image cold start: the vLLM tutorial took 3–8 min. Pre-build images early, use `nvcr.io/nvidia/pytorch` bases (pre-warmed) and cache weights in a Volume.
7. `authenticated=True` ScalingGroups need a Chalk token, so do not expose it from the browser. Put a backend proxy in front.
8. Egress costs and bandwidth are billed per GiB on Serverless. "Unlimited credits" is claimed by the organizers but not documented. Window COG reads to AOIs.
9. Planetary Computer SAS tokens expire. Re-sign items inside each function call, not once at plan time.
10. GFW, EE and CDSE terms are non-commercial. A hackathon demo should be fine; add attribution.
