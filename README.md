# OpenWrt cho SDMC NR3053 (MediaTek MT7981 / Filogic)

Firmware **OpenWrt** tự động build hàng tuần cho **SDMC NR3053** (`mediatek/filogic`), hỗ trợ cả bản **Stable (`25.12.x`)** và **SNAPSHOT (`main`)**.

## Tính năng tích hợp sẵn
- **DTS riêng:** `mt7981b-sdmc-nr3053.dts` (3 cổng LAN: `lan1 lan2 lan3`, 1 cổng WAN: `wan`).
- **Driver SPI-NAND Dosilicon (`DS35Q2GBS`):** tự động vá kernel qua `scripts/add-dosilicon.py` và `kernel/dosilicon.c`.
- **Tối ưu mặc định khi khởi động lần đầu (`uci-defaults`):**
  - Múi giờ Việt Nam (`Asia/Ho_Chi_Minh`, `ICT-7`).
  - Bật sẵn **SU/MU Beamforming & MU-MIMO** (Wi-Fi 5/6) đúng cấp **`wifi-device` (`radio0`, `radio1`)** — mọi SSID tạo sau đều tự động thừa hưởng.
  - Bật sẵn **`irqbalance`**.
- **Gói mặc định (`seed.config`):** `luci`, `htop`, `curl`, `iwinfo`, `wpad-openssl`, `kmod-wireguard`, `kmod-mt7915e`, `ip6tables-nft`, `iptables-mod-conntrack-extra`, `libstdcpp`.
- **Tự động dọn dẹp:** giữ lại 2 lần chạy gần nhất và xóa các deployment `github-pages` cũ (`inactive`) sau mỗi lần build.

## Lịch build tự động (GitHub Actions)

| Workflow | File | Lịch chạy (Thứ Hai) | Tag Release | Kho package (`apk`) |
| :--- | :--- | :--- | :--- | :--- |
| **Stable (`25.12.x`)** | `.github/workflows/build-stable.yml` | **01:00 UTC (08:00 VN)** | `v25.12.x` (`Latest`) | `releases/<VERSION>/targets/mediatek/filogic/packages/` |
| **SNAPSHOT (`main`)** | `.github/workflows/build-snapshot.yml` | **05:00 UTC (12:00 VN)** | `snapshot-latest` (`Pre-release`) | `snapshots/targets/mediatek/filogic/packages/` |

> Hai workflow chạy cách nhau **4 tiếng** và tách riêng 2 thư mục trên nhánh `packages` (GitHub Pages), nên không đè hay lẫn `kmod`/vermagic của nhau.

## Cấu trúc thư mục
| Đường dẫn | Mô tả |
| :--- | :--- |
| `.github/workflows/build-stable.yml` | Build bản OpenWrt Stable `25.12.x` hàng tuần |
| `.github/workflows/build-snapshot.yml` | Build bản OpenWrt SNAPSHOT (`main`) hàng tuần |
| `mt7981b-sdmc-nr3053.dts` | Device Tree cho SDMC NR3053 |
| `kernel/dosilicon.c` | Driver SPI-NAND Dosilicon DS35Q2GBS |
| `scripts/add-dosilicon.py` | Script chèn driver Dosilicon vào cây kernel |
| `seed.config` | Cấu hình gói mặc định khi build firmware |
| `uboot.fip` | Bootloader FIP tham khảo (không tự động ghi khi flash firmware) |

## Lưu ý khi flash firmware
- Kiểm tra đúng phần cứng **SDMC NR3053** và chọn đúng file (`factory.bin`, `sysupgrade.bin`, hoặc `initramfs-kernel.bin`).
- Đối chiếu mã băm trong `sha256sums.txt` trước khi nạp firmware.
- Các phân vùng bootloader (`BL2`, `FIP`, `U-Boot env`) không nằm trong firmware build tự động. Không tự ý ghi `uboot.fip` nếu chưa xác minh tương thích và chưa có phương án cứu brick.
- Sau khi flash, bạn có thể cài thêm `usteer`, `luci-app-usteer`, `https-dns-proxy`, `adblock`, `luci-proto-wireguard`, `luci-app-samba4`, `luci-app-ddns` trực tiếp qua `apk`.
