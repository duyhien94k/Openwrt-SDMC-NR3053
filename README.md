# OpenWrt cho SDMC NR3053 (MT7981B)

Kho tự động biên dịch firmware **OpenWrt 25.12 stable** cho thiết bị **SDMC NR3053** (Viettel Home WiFi NR3053, chip MediaTek Filogic `MT7981B`).

## Tổng quan

- **Mã nguồn:** Tag chính thức `v25.12.x` từ [openwrt/openwrt](https://github.com/openwrt/openwrt) (kernel 6.12).
- **Target / Profile:** `mediatek/filogic` — `sdmc_nr3053` (`viettel,nr3053`, `sdmc,nr3053`).
- **Lịch build:** GitHub Actions tự động kiểm tra và build mỗi **thứ Hai lúc 01:00 UTC (08:00 giờ Việt Nam)**, hoặc chạy thủ công qua tab **Actions → Run workflow** (hỗ trợ chỉ định `version` và bật `force_rebuild`).
- **Sản phẩm phát hành:** Các file firmware (`sysupgrade.bin`, `factory.bin`, `initramfs-kernel.bin`) kèm `sha256sums.txt` được đăng tại mục **Releases**.
- **Kho package (`apk`):** Toàn bộ `kmod-*` và các gói target-specific (`nonshared`) khớp `vermagic` kernel được xuất bản lên nhánh `packages` và phục vụ qua GitHub Pages.

## Cấu trúc kho

| Đường dẫn | Vai trò |
| --- | --- |
| `.github/workflows/build.yml` | Quy trình CI tự động tải mã nguồn, vá kernel, build firmware, đẩy kho `packages` và tạo Release |
| `seed.config` | Cấu hình gốc (chép thành `.config` và chuẩn hóa bằng `make defconfig`) |
| `mt7981b-sdmc-nr3053.dts` | Device Tree của thiết bị SDMC NR3053 |
| `kernel/dosilicon.c` | Driver SPI-NAND Dosilicon (`DS35Q2GBS`), được chèn vào cây kernel 6.12 trước khi build |
| `scripts/add-dosilicon.py` | Script tự động tích hợp `dosilicon.c` vào cây kernel và kiểm tra từng vị trí chèn |
| `uboot.fip` | Bootloader tham khảo (quy trình build tự động không sử dụng file này) |

## Điểm nổi bật của cấu hình

- **Kho target đầy đủ:** Bật cả `CONFIG_ALL_KMODS=y` và `CONFIG_ALL_NONSHARED=y` để build toàn bộ `kmod-*` (khớp `vermagic` kernel tự build) và các gói target-specific (như `block-mount`, `blockd`, `uqmi`, `umbim`, `mtd-utils`...) lên kho `packages`, giữ kích thước firmware gọn mà vẫn cài bổ sung qua `apk` dễ dàng.
- **Cấu hình feed `apk`:** Firmware ghi đè `/etc/apk/repositories.d/distfeeds.list` để trỏ feed `targets/mediatek/filogic` về GitHub Pages của kho này, đồng thời dùng trực tiếp các feed userspace chính thức (`base`, `luci`, `packages`, `routing`, `telephony`) từ `downloads.openwrt.org`.
- **Wi-Fi & Mạng:**
  - 3 cổng LAN (`lan1`, `lan2`, `lan3`) + 1 cổng WAN (`wan`) được khai báo trong `02_network`.
  - Stack Wi-Fi MT7981 tích hợp (`kmod-mt7915e`, `kmod-mt7981-firmware`, `mt7981-wo-firmware`) dùng `wpad-openssl`.
  - Bật sẵn SU/MU Beamforming (Wi-Fi 5/6) và `irqbalance` ở lần khởi động đầu (`99-wifi-irq`).
  - Tích hợp `bridger`, `kmod-tcp-bbr`, `kmod-wireguard`, `iptables-nft`, `ip6tables-nft`.
- **Hệ thống & Tiện ích:**
  - Múi giờ Việt Nam (`Asia/Ho_Chi_Minh`, `ICT-7`) đặt tự động ở lần khởi động đầu (`99-timezone`).
  - Giao diện web LuCI (`luci`, `luci-theme-bootstrap`, `uhttpd`) và các công cụ dòng lệnh `htop`, `curl`, `tcpdump`, `iperf3`, `ip-full`, `iw`, `iwinfo`.
- **Hỗ trợ mod USB:** Node `usb@11200000` và `usb-phy@11e10000` đã được bật sẵn (`status = "okay"`) trong DTS; firmware mặc định vẫn giữ gọn cho máy không mod (chỉ cài gói qua `apk` khi cần dùng USB, ví dụ `kmod-usb3`, `kmod-usb-xhci-mtk`, `kmod-usb-storage`, `block-mount`, `kmod-usb-serial-xr`).
- **SPI-NAND Dosilicon:** Tự động thêm driver `kernel/dosilicon.c` cho chip nhớ `DS35Q2GBS` sau bước `make target/linux/prepare`.

## Quy trình build tự động

1. Tìm tag stable `v25.12.x` mới nhất trên `openwrt/openwrt` (hoặc dùng phiên bản nhập tay).
2. Bỏ qua nếu Release tương ứng đã tồn tại, trừ khi bật `force_rebuild`.
3. Clone OpenWrt, cập nhật & cài đặt feeds, thêm `mt7981b-sdmc-nr3053.dts`, khai báo `Device/sdmc_nr3053` trong `filogic.mk` và cấu hình cổng mạng trong `02_network`.
4. Chèn `distfeeds.list` và các script `uci-defaults` (`99-timezone`, `99-wifi-irq`).
5. Nạp `seed.config`, chạy `make defconfig`, kiểm tra các gói chủ chốt và tải source (`make download`).
6. Chạy `make target/linux/prepare` và chạy `scripts/add-dosilicon.py` để chèn driver SPI-NAND Dosilicon vào kernel 6.12.
7. Biên dịch firmware và kho package.
8. Force-push kho `.apk` + `packages.adb` lên nhánh `packages`, tạo `sha256sums.txt` và đăng GitHub Release.

## Build thủ công

Quy trình GitHub Actions (`.github/workflows/build.yml`) là đường build chuẩn. Nếu muốn build cục bộ trên máy Linux:

```bash
# 1. Clone repo này và OpenWrt v25.12.x
git clone https://github.com/duyhien94k/Openwrt-SDMC-NR3053.git nr3053
git clone --depth 1 -b v25.12.7 https://github.com/openwrt/openwrt.git openwrt

# 2. Cập nhật và cài feeds
cd openwrt
./scripts/feeds update -a
./scripts/feeds install -a

# 3. Chép DTS (và thêm khối Device/sdmc_nr3053 + 02_network tương tự build.yml)
mkdir -p target/linux/mediatek/files-6.12/arch/arm64/boot/dts/mediatek/
cp ../nr3053/mt7981b-sdmc-nr3053.dts target/linux/mediatek/files-6.12/arch/arm64/boot/dts/mediatek/

# 4. Nạp cấu hình và tải gói nguồn
cp ../nr3053/seed.config .config
make defconfig
make download -j"$(nproc)"

# 5. Chèn driver SPI-NAND Dosilicon vào cây kernel 6.12
make target/linux/prepare -j"$(nproc)"
KDIR=$(find build_dir -maxdepth 4 -type d -path '*/linux-mediatek_filogic/linux-6.12*' | head -n 1)
python3 ../nr3053/scripts/add-dosilicon.py "$KDIR" ../nr3053/kernel/dosilicon.c

# 6. Biên dịch
make -j"$(nproc)"
```

## Sử dụng với máy mod USB

Device Tree đã bật sẵn `usb@11200000` và `usb-phy@11e10000`. Nguồn VBUS 5V cho cổng USB ngoài cần cấp riêng từ mạch hạ áp (DTS chỉ khai báo nguồn nội bộ 3.3V cho PHY).

Sau khi flash firmware, cài thêm gói cần dùng bằng `apk`:

```sh
apk update
apk add kmod-usb3 kmod-usb-xhci-mtk

# Nếu cắm USB / ổ cứng ngoài
apk add kmod-usb-storage kmod-usb-storage-uas block-mount kmod-fs-ext4

# Nếu cắm thiết bị USB-Serial (Exar/MaxLinear)
# Lưu ý: trên kernel 6.12 dùng gói chính thức kmod-usb-serial-xr
# thay cho driver out-of-tree cũ kmod-usb-serial-xr_usb_serial_common
apk add kmod-usb-serial-xr
```

## Ghi chú về nhánh `packages` và GitHub Pages

- Nhánh `packages` được đẩy dưới dạng một commit gốc mới (`--orphan`) sau mỗi lần build để tránh repo phình to theo thời gian.
- Chỉ giữ lại **2 phiên bản** gần nhất trong `releases/<phiên bản>/`.
- Cần bật GitHub Pages thủ công một lần trong **Settings → Pages → Deploy from a branch → `packages` / `/ (root)`**.

## Lưu ý khi flash

- Kiểm tra đúng phần cứng **SDMC NR3053** và chọn đúng loại file (`factory.bin`, `sysupgrade.bin`, hoặc `initramfs-kernel.bin`).
- Đối chiếu mã băm trong `sha256sums.txt` trước khi nạp firmware.
- Các phân vùng bootloader (`BL2`, `FIP`, `U-Boot env`) không nằm trong firmware build tự động. Không tự ý ghi `uboot.fip` nếu chưa xác minh tương thích và chưa có phương án cứu brick.

## EasyMesh (prplMesh) & LuCI `Network → EasyMesh`

- **Giao diện `luci-app-prplmesh`:** Tương thích trực tiếp với theme mặc định **Bootstrap** của OpenWrt 25.12, được đóng gói thành `.apk` (`CONFIG_PACKAGE_luci-app-prplmesh=m`, phụ thuộc `+prplmesh`). Sau khi cài, vào **`Network → EasyMesh`** sẽ có 2 tab:
  - **Monitor:** Theo dõi trạng thái service (`Start / Stop / Restart`), vai trò Agent/Controller, kiểu backhaul, các radio Wi-Fi đang hoạt động và log (`prplmesh`, `beerocks`, `1905`, `hostapd`).
  - **Configuration:** Chỉnh trực tiếp `/etc/config/prplmesh` (General, Backhaul, Roaming & Steering, `wifi-device`, `bss_profile`).
- **Gói `prplmesh` (`v6.2.0`):** Được build dạng module (`CONFIG_PACKAGE_prplmesh=m`) từ commit `0320ff7` trên `openwrt/packages` master. Ngoài workflow full firmware (`build.yml`), có sẵn workflow build nhanh riêng file `.apk` bằng OpenWrt 25.12.7 SDK (`build-prplmesh-sdk.yml`).

### Cài thử giao diện `Network → EasyMesh` trên router đang chạy
```sh
rm -rf /tmp/obs && mkdir -p /tmp/obs && \
curl -fsSL https://github.com/duyhien94k/Openwrt-SDMC-NR3053/archive/refs/heads/main.tar.gz | \
tar -xz -C /tmp/obs && \
sh /tmp/obs/Openwrt-SDMC-NR3053-main/luci-app-prplmesh/install.sh
```

Gỡ bỏ:
```sh
sh /tmp/obs/Openwrt-SDMC-NR3053-main/luci-app-prplmesh/install.sh --uninstall
```

### Cài gói `prplmesh`
Sau khi cài từ Release `prplmesh-test-25.12.7` (hoặc `apk add luci-app-prplmesh` từ kho `packages` của bản build full), đổi tên interface Wi-Fi thành `wlan0`/`wlan1` trong `/etc/config/wireless` nếu cần, rồi bật dịch vụ trong **`Network → EasyMesh → Monitor`** hoặc qua CLI:

```sh
/etc/init.d/prplmesh enable
/etc/init.d/prplmesh start
logread -f | grep -iE 'prplmesh|beerocks|1905'
```