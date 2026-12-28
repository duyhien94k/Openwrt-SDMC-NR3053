'use strict';
'require view';
'require fs';
'require rpc';
'require uci';
'require ui';
'require poll';

const callServiceList = rpc.declare({
	object: 'service',
	method: 'list',
	params: [ 'name' ],
	expect: { '': {} }
});

const callIwDevices = rpc.declare({
	object: 'iwinfo',
	method: 'devices',
	expect: { devices: [] }
});

const callIwInfo = rpc.declare({
	object: 'iwinfo',
	method: 'info',
	params: [ 'device' ],
	expect: {}
});

const callIwAssoc = rpc.declare({
	object: 'iwinfo',
	method: 'assoclist',
	params: [ 'device' ],
	expect: { results: [] }
});

return view.extend({
	handleServiceAction(action) {
		return fs.exec('/etc/init.d/prplmesh', [ action ]).then((res) => {
			if (res.code === 0)
				ui.addNotification(null, E('p', _('Service action "%s" completed.').format(action)));
			else
				ui.addNotification(null, E('p', _('Failed to %s prplmesh: %s').format(action, res.stderr || res.stdout || res.code)), 'error');
		}).catch((err) => {
			ui.addNotification(null, E('p', _('Error: %s').format(err.message)), 'error');
		});
	},

	load() {
		return Promise.all([
			uci.load('prplmesh').catch(() => null),
			callServiceList('prplmesh').catch(() => ({})),
			fs.stat('/etc/init.d/prplmesh').catch(() => null),
			fs.exec('/sbin/logread', [ '-l', '120' ]).catch(() => ({ stdout: '' })),
			callIwDevices().then((devs) => Promise.all(
				devs.map((d) => Promise.all([
					callIwInfo(d).catch(() => ({})),
					callIwAssoc(d).catch(() => ([]))
				]).then(([info, assoc]) => ({ device: d, info, assoc })))
			)).catch(() => ([]))
		]);
	},

	renderStatus(svc, initStat) {
		const installed = !!initStat;
		const instances = (svc && svc.prplmesh && svc.prplmesh.instances) || {};
		const running = Object.keys(instances).some((k) => instances[k] && instances[k].running);

		const role = uci.get('prplmesh', 'config', 'management_mode') || 'Multi-AP-Agent';
		const enabled = uci.get('prplmesh', 'config', 'enabled') === '1';
		const wired = uci.get('prplmesh', 'config', 'wired_backhaul') === '1';
		const bhIface = uci.get('prplmesh', 'config', 'backhaul_wire_iface') || 'br-lan';
		const bhBand = uci.get('prplmesh', 'config', 'backhaul_band') || 'auto';
		const mandIfaces = uci.get('prplmesh', 'config', 'mandatory_interfaces') || 'wlan0,wlan1';
		const onboarding = uci.get('prplmesh', 'config', 'onboarding') === '1';

		const badgeText = !installed
			? _('Not installed')
			: (running ? _('Running') : _('Stopped'));
		const badgeColor = !installed ? '#b45309' : (running ? '#16a34a' : '#dc2626');

		return E('div', { 'class': 'table cbi-section-table' }, [
			E('div', { 'class': 'tr' }, [
				E('div', { 'class': 'td left', 'style': 'width:34%;font-weight:bold' }, _('Package / Service')),
				E('div', { 'class': 'td left' }, [
					E('span', { 'style': `color:${badgeColor};font-weight:bold` }, badgeText),
					!installed ? E('span', {}, ' — ' + _('Install prplmesh APK to enable runtime control.')) : ''
				])
			]),
			E('div', { 'class': 'tr' }, [
				E('div', { 'class': 'td left', 'style': 'font-weight:bold' }, _('Enabled in UCI')),
				E('div', { 'class': 'td left' }, enabled ? _('Yes') : _('No'))
			]),
			E('div', { 'class': 'tr' }, [
				E('div', { 'class': 'td left', 'style': 'font-weight:bold' }, _('Role')),
				E('div', { 'class': 'td left' }, role)
			]),
			E('div', { 'class': 'tr' }, [
				E('div', { 'class': 'td left', 'style': 'font-weight:bold' }, _('Backhaul')),
				E('div', { 'class': 'td left' }, wired ? _('Wired (%s)').format(bhIface) : _('Wireless (band: %s)').format(bhBand))
			]),
			E('div', { 'class': 'tr' }, [
				E('div', { 'class': 'td left', 'style': 'font-weight:bold' }, _('Mandatory Interfaces')),
				E('div', { 'class': 'td left' }, mandIfaces)
			]),
			E('div', { 'class': 'tr' }, [
				E('div', { 'class': 'td left', 'style': 'font-weight:bold' }, _('Onboarding Mode')),
				E('div', { 'class': 'td left' }, onboarding ? _('Active (waiting for Controller)') : _('Completed / Off'))
			])
		]);
	},

	renderRadios(radios) {
		if (!radios || radios.length === 0)
			return E('em', _('No active wireless interfaces reported by iwinfo.'));

		const rows = [
			E('tr', { 'class': 'tr table-titles' }, [
				E('th', { 'class': 'th' }, _('Interface')),
				E('th', { 'class': 'th' }, _('SSID')),
				E('th', { 'class': 'th' }, _('Channel / Mode')),
				E('th', { 'class': 'th' }, _('TX Power')),
				E('th', { 'class': 'th' }, _('Noise')),
				E('th', { 'class': 'th' }, _('Clients'))
			])
		];

		radios.forEach((r) => {
			const i = r.info || {};
			rows.push(E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td' }, r.device),
				E('td', { 'class': 'td' }, i.ssid || '—'),
				E('td', { 'class': 'td' }, `${i.channel || '—'} (${i.htmode || '—'})`),
				E('td', { 'class': 'td' }, i.txpower != null ? `${i.txpower} dBm` : '—'),
				E('td', { 'class': 'td' }, i.noise != null ? `${i.noise} dBm` : '—'),
				E('td', { 'class': 'td' }, String((r.assoc || []).length))
			]));
		});

		return E('table', { 'class': 'table' }, rows);
	},

	filterLogs(stdout) {
		const lines = (stdout || '').split('\n').filter((l) => /prplmesh|beerocks|1905|hostapd/i.test(l));
		return lines.length ? lines.slice(-40).join('\n') : _('No prplMesh / beerocks / 1905 log entries found yet.');
	},

	render([ _uciLoaded, svc, initStat, logRes, radios ]) {
		const installed = !!initStat;
		const statusBox = E('div', { 'id': 'prplmesh-status-box' }, this.renderStatus(svc, initStat));
		const radioBox = E('div', { 'id': 'prplmesh-radio-box' }, this.renderRadios(radios));
		const logPre = E('pre', { 'id': 'prplmesh-log-pre', 'style': 'max-height:300px;overflow:auto;font-size:12px' }, this.filterLogs(logRes && logRes.stdout));

		const controls = E('div', { 'class': 'cbi-page-actions', 'style': 'justify-content:flex-start;margin-bottom:10px' }, [
			E('button', {
				'class': 'btn cbi-button cbi-button-positive',
				'disabled': !installed ? '' : null,
				'click': ui.createHandlerFn(this, 'handleServiceAction', 'start')
			}, _('Start')),
			' ',
			E('button', {
				'class': 'btn cbi-button cbi-button-negative',
				'disabled': !installed ? '' : null,
				'click': ui.createHandlerFn(this, 'handleServiceAction', 'stop')
			}, _('Stop')),
			' ',
			E('button', {
				'class': 'btn cbi-button cbi-button-apply',
				'disabled': !installed ? '' : null,
				'click': ui.createHandlerFn(this, 'handleServiceAction', 'restart')
			}, _('Restart'))
		]);

		poll.add(L.bind(() => Promise.all([
			callServiceList('prplmesh').catch(() => ({})),
			fs.stat('/etc/init.d/prplmesh').catch(() => null),
			fs.exec('/sbin/logread', [ '-l', '120' ]).catch(() => ({ stdout: '' })),
			callIwDevices().then((devs) => Promise.all(
				devs.map((d) => Promise.all([
					callIwInfo(d).catch(() => ({})),
					callIwAssoc(d).catch(() => ([]))
				]).then(([info, assoc]) => ({ device: d, info, assoc })))
			)).catch(() => ([]))
		]).then(([ newSvc, newStat, newLog, newRadios ]) => {
			statusBox.innerHTML = '';
			statusBox.appendChild(this.renderStatus(newSvc, newStat));
			radioBox.innerHTML = '';
			radioBox.appendChild(this.renderRadios(newRadios));
			logPre.textContent = this.filterLogs(newLog && newLog.stdout);
		}), this), 5);

		return E('div', { 'class': 'cbi-map' }, [
			E('h2', {}, _('EasyMesh (prplMesh) — Monitor')),
			E('div', { 'class': 'cbi-map-descr' }, _('Monitor service status, wireless interfaces, and EasyMesh logs. Switch to the Configuration tab to adjust Agent/Controller settings.')),
			E('div', { 'class': 'cbi-section' }, [
				E('h3', {}, _('Service Status')),
				statusBox,
				controls
			]),
			E('div', { 'class': 'cbi-section' }, [
				E('h3', {}, _('Wireless Interfaces')),
				radioBox
			]),
			E('div', { 'class': 'cbi-section' }, [
				E('h3', {}, _('Recent Logs (prplmesh / beerocks / 1905 / hostapd)')),
				logPre
			])
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
