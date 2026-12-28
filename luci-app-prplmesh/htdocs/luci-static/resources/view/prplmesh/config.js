'use strict';
'require view';
'require form';
'require fs';
'require ui';

return view.extend({
	render() {
		let m, s, o;

		m = new form.Map('prplmesh', _('EasyMesh (prplMesh) — Configuration'),
			_('Configure prplMesh settings in /etc/config/prplmesh. Note: on SDMC NR3053, wireless interfaces should be named wlan0 / wlan1 in /etc/config/wireless for beerocks.'));

		s = m.section(form.NamedSection, 'config', 'prplmesh', _('General Settings'));
		s.anonymous = false;
		s.addremove = false;

		s.tab('general', _('General'));
		s.tab('backhaul', _('Backhaul'));
		s.tab('roaming', _('Roaming & Steering'));

		o = s.taboption('general', form.Flag, 'enabled', _('Enable prplMesh'));
		o.rmempty = false;

		o = s.taboption('general', form.ListValue, 'management_mode', _('Management Mode'));
		o.value('Multi-AP-Agent', _('Multi-AP Agent (Mesh Node)'));
		o.value('Multi-AP-Controller-and-Agent', _('Multi-AP Controller + Agent'));
		o.default = 'Multi-AP-Agent';

		o = s.taboption('general', form.Flag, 'onboarding', _('Onboarding Mode'),
			_('Enable while waiting for the Controller to push SSID/security settings.'));
		o.default = '1';

		o = s.taboption('general', form.Flag, 'master', _('Master / Controller'));
		o.default = '0';

		o = s.taboption('general', form.Flag, 'gateway', _('Gateway Mode'));
		o.default = '0';

		o = s.taboption('general', form.Value, 'mandatory_interfaces', _('Mandatory Interfaces'),
			_('Comma-separated hostapd interfaces (e.g. wlan0,wlan1).'));
		o.placeholder = 'wlan0,wlan1';

		o = s.taboption('general', form.ListValue, 'mode_enabled', _('Default Security Mode'));
		o.value('WPA2-Personal', 'WPA2-Personal');
		o.value('WPA3-Personal', 'WPA3-Personal');
		o.value('WPA2-WPA3-Personal', 'WPA2/WPA3-Personal');
		o.default = 'WPA2-Personal';

		o = s.taboption('general', form.Value, 'ssid', _('SSID (optional)'),
			_('Leave empty for Agent onboarding so the Controller pushes it automatically.'));
		o.rmempty = true;

		o = s.taboption('general', form.Value, 'key_passphrase', _('Key Passphrase (optional)'));
		o.password = true;
		o.rmempty = true;

		// Backhaul tab
		o = s.taboption('backhaul', form.Flag, 'wired_backhaul', _('Wired Backhaul'),
			_('Enable for Ethernet backhaul (recommended for initial pairing).'));
		o.default = '1';

		o = s.taboption('backhaul', form.Value, 'backhaul_wire_iface', _('Wired Backhaul Interface'),
			_('Bridge interface for wired backhaul (e.g. br-lan), or "none" for wireless backhaul.'));
		o.placeholder = 'br-lan';
		o.default = 'br-lan';

		o = s.taboption('backhaul', form.ListValue, 'backhaul_band', _('Wireless Backhaul Band'));
		o.value('auto', 'auto');
		o.value('5g', '5g');
		o.value('2g', '2g');
		o.default = 'auto';

		// Roaming & Steering tab
		o = s.taboption('roaming', form.Flag, 'band_steering', _('Band Steering'));
		o.default = '1';

		o = s.taboption('roaming', form.Flag, 'client_11k_roaming', _('802.11k Client Roaming'));
		o.default = '1';

		o = s.taboption('roaming', form.Flag, 'client_roaming', _('Client Roaming'));
		o.default = '1';

		o = s.taboption('roaming', form.Flag, 'load_balancing', _('Load Balancing'));
		o.default = '0';

		o = s.taboption('roaming', form.Flag, 'dfs_reentry', _('DFS Re-entry'));
		o.default = '1';

		o = s.taboption('roaming', form.Value, 'roaming_hysteresis_percent_bonus', _('Roaming Hysteresis Bonus (%)'));
		o.datatype = 'range(0,100)';
		o.default = '10';

		o = s.taboption('roaming', form.Value, 'steering_disassoc_timer_msec', _('Steering Disassoc Timer (ms)'));
		o.datatype = 'uinteger';
		o.default = '200';

		o = s.taboption('roaming', form.Value, 'link_metrics_request_interval_sec', _('Link Metrics Interval (sec)'));
		o.datatype = 'uinteger';
		o.default = '60';

		// wifi-device sections
		s = m.section(form.TypedSection, 'wifi-device', _('Radio Mapping (wifi-device)'));
		s.addremove = true;
		s.anonymous = false;

		o = s.option(form.Value, 'hostap_iface', _('hostapd Interface'));
		o.placeholder = 'wlan0';

		o = s.option(form.Value, 'wireless_section', _('UCI Wireless Section'));
		o.placeholder = 'default_radio0';

		o = s.option(form.Value, 'wireless_device', _('UCI Wireless Device'));
		o.placeholder = 'radio0';

		o = s.option(form.Value, 'hostap_iface_steer_vaps', _('Steer VAPs'));
		o.placeholder = 'wlan0';

		o = s.option(form.Flag, 'dcs_enable', _('DCS Enable'));
		o.default = '0';

		// bss_profile sections
		s = m.section(form.TypedSection, 'bss_profile', _('BSS Profiles'));
		s.addremove = true;
		s.anonymous = false;

		o = s.option(form.Value, 'ssid', _('SSID'));
		o.rmempty = true;

		o = s.option(form.Value, 'key', _('Passphrase'));
		o.password = true;
		o.rmempty = true;

		o = s.option(form.ListValue, 'encryption', _('Encryption'));
		o.value('sae-mixed', 'WPA2/WPA3 Mixed (sae-mixed)');
		o.value('psk2', 'WPA2-PSK (psk2)');
		o.value('sae', 'WPA3-SAE (sae)');
		o.default = 'sae-mixed';

		o = s.option(form.Value, 'bands', _('Bands'), _('Space-separated, e.g. "2g 5g".'));
		o.placeholder = '2g 5g';

		o = s.option(form.Flag, 'fronthaul', _('Fronthaul'));
		o.default = '1';

		o = s.option(form.Flag, 'backhaul', _('Backhaul'));
		o.default = '0';

		return m.render();
	}
});
