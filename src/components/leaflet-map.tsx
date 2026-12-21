/**
 * Peta LeafletJS di dalam WebView (dikembangkan dari Acara 11).
 *
 * Komunikasi dua arah:
 * - React Native -> peta: injectJavaScript memanggil window.jk.update(state)
 * - Peta -> React Native: window.ReactNativeWebView.postMessage(...) saat marker ditekan
 */
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ComponentType, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView as RNWebView, type WebViewMessageEvent } from 'react-native-webview';

import { Colors } from '@/constants/theme';
import { UNLOCK_RADIUS_M } from '@/lib/geo';
import type { LatLng } from '@/lib/types';

type WebViewHandle = { injectJavaScript: (script: string) => void };

/**
 * Tipe props react-native-webview 14 bentrok dengan tipe React Native 0.88
 * (hasil gabungannya menjadi `never`), jadi komponennya diberi tipe ulang.
 */
const WebView = RNWebView as unknown as ComponentType<Record<string, unknown> & { ref?: Ref<WebViewHandle> }>;

export type MapQuest = {
  id: string;
  order: number;
  name: string;
  lat: number;
  lng: number;
  state: 'done' | 'open' | 'far';
};

/** Jejak dari Buku Jejak; note = cuplikan catatan untuk popup */
export type MapNote = { id: string; title: string; note: string; lat: number; lng: number };

export type MapState = {
  quests: MapQuest[];
  notes: MapNote[];
  user: LatLng | null;
  simulated: boolean;
  selectedId: string | null;
  /** Ruang yang tertutup elemen di atas peta (px), agar marker tidak tersembunyi */
  padding: { top: number; bottom: number };
};

export type LeafletMapHandle = { focusUser: () => void; fitAll: () => void };

type Props = MapState & { onSelectQuest: (id: string) => void; onDeselect: () => void };

export const LeafletMap = forwardRef<LeafletMapHandle, Props>(function LeafletMap(
  { quests, notes, user, simulated, selectedId, padding, onSelectQuest, onDeselect },
  ref,
) {
  const webRef = useRef<WebViewHandle>(null);
  const [loaded, setLoaded] = useState(false);

  const run = (js: string) => webRef.current?.injectJavaScript(`${js}; true;`);

  useImperativeHandle(ref, () => ({
    focusUser: () => run('window.jk && window.jk.focusUser()'),
    fitAll: () => run('window.jk && window.jk.fitAll()'),
  }));

  useEffect(() => {
    if (!loaded) return;
    const state: MapState = { quests, notes, user, simulated, selectedId, padding };
    run(`window.jk && window.jk.update(${JSON.stringify(state)})`);
  }, [loaded, quests, notes, user, simulated, selectedId, padding.top, padding.bottom]);

  function handleMessage(event: WebViewMessageEvent) {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'select' && typeof msg.id === 'string') onSelectQuest(msg.id);
      else if (msg.type === 'deselect') onDeselect();
    } catch {
      // abaikan pesan yang bukan JSON
    }
  }

  return (
    <View style={styles.container}>
      <WebView
        ref={webRef}
        originWhitelist={['*']}
        source={{ html: MAP_HTML, baseUrl: 'https://jejakkala.local/' }}
        onLoadEnd={() => setLoaded(true)}
        onMessage={handleMessage}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.malam },
  webview: { flex: 1, backgroundColor: Colors.malam },
});

const MAP_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: ${Colors.malam}; }
    .leaflet-container { font-family: sans-serif; }
    .leaflet-control-layers, .leaflet-bar a {
      background: ${Colors.jati}; color: ${Colors.gading}; border-color: ${Colors.jatiTerang};
    }
    .leaflet-control-layers { border-radius: 10px; border: 1px solid ${Colors.jatiTerang} !important; }
    .leaflet-control-layers-expanded { padding: 8px 12px; }
    .leaflet-top { margin-top: var(--top-pad, 120px); }
    .leaflet-bottom { margin-bottom: var(--bottom-pad, 0px); }
    /* Atribusi wajib (lisensi OSM/ESRI): diperkecil dan dirapatkan ke pojok kanan bawah */
    .leaflet-control-attribution { background: rgba(28,18,12,.75) !important; color: ${Colors.gadingRedup};
      font-size: 9px; line-height: 14px; padding: 1px 5px !important; margin: 0 !important; border-top-left-radius: 6px; }
    .leaflet-control-attribution a { color: ${Colors.prada}; }

    /* Penanda misi: cincin emas bernomor urut */
    .q { width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center;
         justify-content: center; font: 600 15px Georgia, serif; box-sizing: border-box;
         box-shadow: 0 2px 6px rgba(0,0,0,.45); transition: transform .15s; }
    .q.open { background: ${Colors.prada}; color: ${Colors.malam}; border: 2px solid ${Colors.gading}; }
    .q.far  { background: ${Colors.malam}; color: ${Colors.prada}; border: 2px solid ${Colors.prada}; }
    .q.done { background: ${Colors.daun}; color: ${Colors.malam}; border: 2px solid ${Colors.gading}; }
    .q.sel  { transform: scale(1.25); box-shadow: 0 0 0 4px rgba(201,162,75,.35), 0 2px 8px rgba(0,0,0,.5); }

    /* Jejak (Buku Jejak): belah ketupat kecil, beda dari lingkaran bernomor milik misi */
    .note { width: 14px; height: 14px; transform: rotate(45deg); background: ${Colors.gading};
            border: 2px solid ${Colors.malam}; box-sizing: border-box; }
    .leaflet-popup-content-wrapper, .leaflet-popup-tip { background: ${Colors.jati}; color: ${Colors.gading}; }
    .leaflet-popup-content { margin: 10px 14px; font: 13px sans-serif; max-width: 220px; }
    .pop-title { font-weight: 600; }
    .pop-note { margin-top: 4px; color: ${Colors.gadingRedup}; line-height: 1.35; }

    /* Legenda kecil di kiri bawah */
    .legend { background: rgba(28,18,12,.88); color: ${Colors.gading}; border: 1px solid ${Colors.jatiTerang};
              border-radius: 10px; padding: 6px 10px; font: 11px sans-serif; line-height: 1.3; }
    .legend-row { display: flex; align-items: center; gap: 8px; }
    .legend-row + .legend-row { margin-top: 4px; }
    .legend-q { width: 14px; height: 14px; border-radius: 50%; background: ${Colors.prada}; color: ${Colors.malam};
                font: 600 9px Georgia, serif; display: flex; align-items: center; justify-content: center; }
    .legend-n { width: 9px; height: 9px; margin: 0 2.5px; transform: rotate(45deg); background: ${Colors.gading};
                border: 1.5px solid ${Colors.malam}; }
    .leaflet-bottom.leaflet-left .leaflet-control { margin-left: 12px; margin-bottom: 12px; }

    /* Posisi pemain */
    .me { width: 18px; height: 18px; border-radius: 50%; background: #5DA9E9;
          border: 3px solid #fff; box-sizing: border-box; box-shadow: 0 0 0 6px rgba(93,169,233,.25); }
    .me.sim { background: ${Colors.wedelTerang}; border-style: dashed; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map = L.map('map', { zoomControl: false }).setView([-7.8215, 110.3962], 15);

    var osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);
    var esri = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: 'Tiles &copy; Esri'
    });
    // Kontrol di kanan atas, di bawah kartu judul (bagian bawah layar tertutup lembar detail)
    L.control.layers({ 'OpenStreetMap': osm, 'Citra Satelit (ESRI)': esri }, null, { position: 'topright' }).addTo(map);
    L.control.zoom({ position: 'topright' }).addTo(map);

    // Tekan area peta di luar marker: tutup kartu detail
    map.on('click', function () { send({ type: 'deselect' }); });

    // Legenda: lingkaran bernomor = misi, belah ketupat = jejakmu (teks tetap, bukan input pengguna)
    var Legend = L.Control.extend({
      onAdd: function () {
        var div = L.DomUtil.create('div', 'legend');
        div.innerHTML =
          '<div class="legend-row"><span class="legend-q">1</span>Misi</div>' +
          '<div class="legend-row"><span class="legend-n"></span>Jejakmu</div>';
        L.DomEvent.disableClickPropagation(div);
        return div;
      }
    });
    new Legend({ position: 'bottomleft' }).addTo(map);

    var questLayer = L.layerGroup().addTo(map);
    var noteLayer = L.layerGroup().addTo(map);
    var userMarker = null;
    var radiusCircle = null;
    var last = null;
    var fitted = false;

    function send(msg) {
      if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
    }

    function fitAll() {
      if (!last || !last.quests.length) return;
      var pts = last.quests.map(function (q) { return [q.lat, q.lng]; });
      map.fitBounds(L.latLngBounds(pts), {
        paddingTopLeft: [40, (last.padding ? last.padding.top : 120) + 20],
        paddingBottomRight: [40, (last.padding ? last.padding.bottom : 0) + 40],
        maxZoom: 17
      });
    }

    function focusUser() {
      if (last && last.user) map.setView([last.user.lat, last.user.lng], 17);
    }

    function update(state) {
      last = state;
      if (state.padding) {
        document.documentElement.style.setProperty('--top-pad', state.padding.top + 'px');
        document.documentElement.style.setProperty('--bottom-pad', state.padding.bottom + 'px');
      }
      questLayer.clearLayers();
      if (radiusCircle) { map.removeLayer(radiusCircle); radiusCircle = null; }

      state.quests.forEach(function (q) {
        var selected = q.id === state.selectedId;
        var label = q.state === 'done' ? '&#10003;' : q.order;
        var icon = L.divIcon({
          className: '',
          html: '<div class="q ' + q.state + (selected ? ' sel' : '') + '">' + label + '</div>',
          iconSize: [38, 38],
          iconAnchor: [19, 19]
        });
        var m = L.marker([q.lat, q.lng], { icon: icon, title: q.name, zIndexOffset: selected ? 1000 : 0 });
        m.on('click', function () { send({ type: 'select', id: q.id }); });
        questLayer.addLayer(m);

        if (selected) {
          // Lingkaran radius buka misi (${UNLOCK_RADIUS_M} m)
          radiusCircle = L.circle([q.lat, q.lng], {
            radius: ${UNLOCK_RADIUS_M},
            color: '${Colors.prada}', weight: 1.5, dashArray: '6 6',
            fillColor: '${Colors.prada}', fillOpacity: 0.08
          }).addTo(map);
        }
      });

      noteLayer.clearLayers();
      (state.notes || []).forEach(function (n) {
        var nIcon = L.divIcon({ className: '', html: '<div class="note"></div>', iconSize: [14, 14], iconAnchor: [7, 7] });
        // Popup judul + cuplikan catatan; textContent agar teks pengguna tidak dibaca sebagai HTML
        var popup = document.createElement('div');
        var pt = document.createElement('div');
        pt.className = 'pop-title';
        pt.textContent = n.title;
        popup.appendChild(pt);
        if (n.note) {
          var pn = document.createElement('div');
          pn.className = 'pop-note';
          pn.textContent = n.note;
          popup.appendChild(pn);
        }
        L.marker([n.lat, n.lng], { icon: nIcon, title: n.title }).bindPopup(popup).addTo(noteLayer);
      });

      if (state.user) {
        var meIcon = L.divIcon({ className: '', html: '<div class="me' + (state.simulated ? ' sim' : '') + '"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
        if (!userMarker) userMarker = L.marker([state.user.lat, state.user.lng], { icon: meIcon, zIndexOffset: 2000 }).addTo(map);
        else { userMarker.setLatLng([state.user.lat, state.user.lng]); userMarker.setIcon(meIcon); }
      } else if (userMarker) {
        map.removeLayer(userMarker); userMarker = null;
      }

      if (!fitted && state.quests.length) { fitAll(); fitted = true; }
    }

    window.jk = { update: update, fitAll: fitAll, focusUser: focusUser };
  </script>
</body>
</html>`;
