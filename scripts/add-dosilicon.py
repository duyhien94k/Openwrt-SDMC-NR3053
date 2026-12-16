#!/usr/bin/env python3
"""Them driver SPI-NAND Dosilicon (DS35Q2GBS...) vao cay kernel OpenWrt da chuan bi.

Chay SAU `make target/linux/prepare`, truoc `make`. Moi buoc sua deu kiem tra
mo neo ton tai dung 1 lan; neu khong, dung ngay de khong build voi driver hong.

usage: add-dosilicon.py <kernel_dir> <path_to_dosilicon.c>
"""
import os
import shutil
import sys

kdir, src = sys.argv[1], sys.argv[2]
spi = os.path.join(kdir, "drivers/mtd/nand/spi")
if not os.path.isdir(spi):
    sys.exit(f"ERROR: khong tim thay {spi}")

# 1) Copy driver
shutil.copyfile(src, os.path.join(spi, "dosilicon.c"))

def edit(path, anchor, insert, after=True):
    with open(path, encoding="utf-8") as f:
        text = f.read()
    n = text.count(anchor)
    if n != 1:
        sys.exit(f"ERROR: mo neo '{anchor.strip()}' xuat hien {n} lan trong {path}")
    new = text.replace(anchor, anchor + insert if after else insert + anchor, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(new)
    print(f"OK: {os.path.relpath(path, kdir)}")

# 2) Makefile: them dosilicon.o vao spinand-objs (make cong don, dat cuoi file cung duoc)
mk = os.path.join(spi, "Makefile")
with open(mk, "a", encoding="utf-8") as f:
    f.write("\nspinand-objs += dosilicon.o\n")
print("OK: drivers/mtd/nand/spi/Makefile")

# 3) core.c: dang ky manufacturer sau ato
edit(os.path.join(spi, "core.c"),
     "\t&ato_spinand_manufacturer,\n",
     "\t&dosilicon_spinand_manufacturer,\n")

# 4) spinand.h: khai bao extern
edit(os.path.join(kdir, "include/linux/mtd/spinand.h"),
     "extern const struct spinand_manufacturer ato_spinand_manufacturer;\n",
     "extern const struct spinand_manufacturer dosilicon_spinand_manufacturer;\n")

print("Xong: driver Dosilicon da duoc them vao cay kernel")
