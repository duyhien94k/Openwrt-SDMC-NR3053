#!/bin/sh
# Cai / go nhanh luci-app-prplmesh (giao dien Network -> Mesh tuong thich Bootstrap)
# Cai dat:
#   sh luci-app-prplmesh/install.sh
# Go bo:
#   sh luci-app-prplmesh/install.sh --uninstall
set -eu

SRC_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)

if [ "${1:-}" = "--uninstall" ]; then
	echo "Dang go luci-app-prplmesh..."
	rm -rf /www/luci-static/resources/view/prplmesh \
	       /usr/share/luci/menu.d/luci-app-prplmesh.json \
	       /usr/share/rpcd/acl.d/luci-app-prplmesh.json
	rm -rf /tmp/luci-indexcache* /tmp/luci-modulecache
	/etc/init.d/rpcd restart
	echo "Da go xong."
	exit 0
fi

echo "Dang cai luci-app-prplmesh tu $SRC_DIR ..."
mkdir -p /www/luci-static/resources/view/prplmesh \
         /usr/share/luci/menu.d \
         /usr/share/rpcd/acl.d

cp "$SRC_DIR/htdocs/luci-static/resources/view/prplmesh/"*.js /www/luci-static/resources/view/prplmesh/
cp "$SRC_DIR/root/usr/share/luci/menu.d/luci-app-prplmesh.json" /usr/share/luci/menu.d/
cp "$SRC_DIR/root/usr/share/rpcd/acl.d/luci-app-prplmesh.json" /usr/share/rpcd/acl.d/

chmod 644 /www/luci-static/resources/view/prplmesh/*.js \
          /usr/share/luci/menu.d/luci-app-prplmesh.json \
          /usr/share/rpcd/acl.d/luci-app-prplmesh.json

# Tao file /etc/config/prplmesh mau neu chua co de tab Configuration mo duoc ngay
if [ ! -f /etc/config/prplmesh ] && [ -f "$SRC_DIR/../docs/prplmesh-agent.config" ]; then
	cp "$SRC_DIR/../docs/prplmesh-agent.config" /etc/config/prplmesh
	chmod 600 /etc/config/prplmesh
	echo "Da chep cau hinh mau /etc/config/prplmesh."
fi

rm -rf /tmp/luci-indexcache* /tmp/luci-modulecache
/etc/init.d/rpcd restart
echo "Xong! Mo LuCI -> Network -> EasyMesh."
