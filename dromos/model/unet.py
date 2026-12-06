"""Small multi-task U-Net: SIC regression (0..10 class value) + SOD classification (6 classes)."""

from __future__ import annotations

import torch
from torch import nn


def conv_block(cin: int, cout: int) -> nn.Sequential:
    return nn.Sequential(
        nn.Conv2d(cin, cout, 3, padding=1, bias=False),
        nn.BatchNorm2d(cout),
        nn.GELU(),
        nn.Conv2d(cout, cout, 3, padding=1, bias=False),
        nn.BatchNorm2d(cout),
        nn.GELU(),
    )


class UNet(nn.Module):
    def __init__(self, in_channels: int, widths: tuple[int, ...] = (32, 64, 128, 256), n_sod: int = 6):
        super().__init__()
        self.down = nn.ModuleList()
        c = in_channels
        for w in widths:
            self.down.append(conv_block(c, w))
            c = w
        self.pool = nn.MaxPool2d(2)
        self.bottleneck = conv_block(widths[-1], widths[-1] * 2)
        self.up = nn.ModuleList()
        self.dec = nn.ModuleList()
        c = widths[-1] * 2
        for w in reversed(widths):
            self.up.append(nn.ConvTranspose2d(c, w, 2, stride=2))
            self.dec.append(conv_block(2 * w, w))
            c = w
        self.sic_head = nn.Conv2d(c, 1, 1)
        self.sod_head = nn.Conv2d(c, n_sod, 1)
        self.multiple = 2 ** len(widths)

    def forward(self, x: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
        skips = []
        for block in self.down:
            x = block(x)
            skips.append(x)
            x = self.pool(x)
        x = self.bottleneck(x)
        for up, dec, skip in zip(self.up, self.dec, reversed(skips)):
            x = dec(torch.cat([up(x), skip], dim=1))
        sic = torch.sigmoid(self.sic_head(x)).squeeze(1) * 10.0  # class value 0..10
        return sic, self.sod_head(x)
