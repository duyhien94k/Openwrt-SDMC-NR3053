OpenWrt cho SDMC NR3053 (MT7981B)

Kho tự động build firmware OpenWrt cho thiết bị SDMC NR3053 (chip MediaTek Filogic, MT7981B).

Tổng quan

• Mã nguồn: tag chính thức v25.12.x của openwrt/openwrt.
• Target: MediaTek Filogic, thiết bị sdmc_nr3053.
• Lịch build: GitHub Actions tự chạy mỗi thứ Hai lúc 01:00 UTC (08:00 giờ Việt Nam), hoặc chạy thủ công.
• Múi giờ firmware: UTC+7, Asia/Ho_Chi_Minh (đặt tự động khi khởi động lần đầu).
• Sản phẩm: file firmware (`sysupgrade`, `factory`, `initramfs`) và `sha256sums.txt`, đăng trong GitHub Release.
• Kho package: kmod và package của bản build được đăng trên nhánh packages, phục vụ qua GitHub Pages.

Cấu trúc kho

Đường dẫn	Vai trò
.github/workflows/build.yml	Quy trình build tự động
seed.config	Cấu hình gốc, được chép thành .config và chuẩn hóa bằng make defconfig
mt7981b-sdmc-nr3053.dts	Device tree của thiết bị
uboot.fip	Bootloader tham khảo. Quy trình tự động không dùng file này
kernel/dosilicon.c	Driver SPI-NAND Dosilicon (DS35Q2GBS), được thêm vào kernel ở bước 7a
scripts/add-dosilicon.py	Script đưa driver vào cây kernel, kiểm tra từng chỗ sửa

Quy trình build tự động

1. Tìm tag stable mới nhất v25.12.x (hoặc dùng phiên bản nhập tay).
2. Nếu release cùng phiên bản đã tồn tại thì bỏ qua, trừ khi bật force_rebuild.
3. Clone mã nguồn OpenWrt, cài feed, thêm DTS và định nghĩa thiết bị.
4. Nạp seed.config, chạy make defconfig, kiểm tra các gói chủ chốt.
5. Biên dịch firmware.
6. Đăng kho package lên nhánh packages, tạo checksum và tạo Release.


Build thủ công

1. Clone repo này.
2. Clone tag chính thức v25.12.x của OpenWrt.
3. Chạy ./scripts/feeds update -a và ./scripts/feeds install -a.
4. Chép mt7981b-sdmc-nr3053.dts vào thư mục DTS của kernel (target/linux/mediatek/files-6.12/arch/arm64/boot/dts/mediatek/).
5. Thêm định nghĩa Device/sdmc_nr3053 từ build.yml vào target/linux/mediatek/image/filogic.mk.
6. Chép seed.config thành .config, chạy make defconfig, make download và make.

Quy trình GitHub Actions là đường build chuẩn. Hướng dẫn thủ công có thể cần điều chỉnh khi OpenWrt thay đổi.

Ghi chú cấu hình

• CONFIG_ALL_KMODS=y được giữ lại để build toàn bộ kmod cho thiết bị. Kmod của OpenWrt chính thức không tương thích với kernel tự build (khác vermagic), nên kho kmod phải được build cùng firmware. Chỉ bỏ tùy chọn này nếu mục tiêu đổi thành image tối giản.
• CONFIG_PACKAGE_default-settings không được chọn. Kho này build từ OpenWrt chính thức, không phải ImmortalWrt.
• Driver Wi-Fi cũ (MT7603, MT76x2, MT7601U) đã bị bỏ khỏi cấu hình. Stack Wi-Fi tích hợp MT7981 vẫn được giữ.
• Gói ngôn ngữ tiếng Việt (luci-i18n-base-vi) được chọn kèm CONFIG_LUCI_LANG_vi=y.
• Mạng: 3 cổng LAN và 1 cổng WAN được khai báo trong 02_network.
• Múi giờ: đặt qua uci-defaults (99-timezone), chạy một lần khi khởi động đầu tiên.

Lưu ý khi flash

• Kiểm tra loại image và phiên bản phần cứng trước khi flash.
• Các file bootloader (BL2, FIP, U-Boot environment) không được đưa vào firmware build tự động. Không ghi các file này nếu chưa xác minh nguồn gốc, tương thích và có phương án khôi phục.
• Trước khi dùng file trong release, kiểm tra checksum trong sha256sums.txt.

Ghi chú về nhánh packages

• Nhánh packages được force-push với một commit gốc mới mỗi lần build, để repo không phình to theo thời gian.
• Chỉ giữ 2 thư mục releases/<phiên bản>/ gần nhất.
• Phải bật GitHub Pages thủ công cho nhánh packages (Settings → Pages → Deploy from a branch → packages / root). Workflow không tự cấu hình việc này.