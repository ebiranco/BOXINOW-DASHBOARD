import maplibregl from 'maplibre-gl';

export function createDeliveryBoxIcon(color: string, size: number = 32, label?: string): string {
  const half = size / 2 - 8;
  const labelHtml = label
    ? '<div style="position:absolute;bottom:-16px;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:9px;font-weight:600;color:' + color + ';text-shadow:0 0 4px ' + color + '66;letter-spacing:0.5px;">' + label + '</div>'
    : '';

  return '<div style="position:relative;width:' + size + 'px;height:' + (size + 8) + 'px;cursor:pointer;" class="box-marker">' +
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 48 48" fill="none">' +
      '<rect x="6" y="14" width="36" height="28" rx="3" fill="' + color + '15" stroke="' + color + '" stroke-width="2"/>' +
      '<path d="M4 14L24 6L44 14" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M4 14V16" stroke="' + color + '" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M44 14V16" stroke="' + color + '" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M24 6V14" stroke="' + color + '" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="24" y1="22" x2="24" y2="42" stroke="' + color + '" stroke-width="1.5" opacity="0.5"/>' +
      '<circle cx="24" cy="10" r="2" fill="' + color + '"/>' +
      '<path d="M18 8C18 8 20 4 24 4C28 4 30 8 30 8" stroke="' + color + '" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>' +
      '<circle cx="14" cy="28" r="3" fill="' + color + '30" stroke="' + color + '" stroke-width="1"/>' +
      '<rect x="30" y="26" width="8" height="5" rx="1" fill="' + color + '30" stroke="' + color + '" stroke-width="1"/>' +
      '<rect x="31" y="27" width="5" height="3" rx="0.5" fill="' + color + '"/>' +
    '</svg>' +
    '<div style="position:absolute;top:' + half + 'px;left:' + half + 'px;width:16px;height:16px;border-radius:50%;border:1.5px solid ' + color + ';animation:boxPulse 2s ease-in-out infinite;pointer-events:none;"></div>' +
    labelHtml +
  '</div>';
}

export function createCityHubIcon(color: string, cityName: string, boxCount: number, aqi: number): string {
  const glow = 40 + boxCount;
  const aqiColor = aqi < 50 ? '#00FF84' : aqi < 100 ? '#FFB800' : aqi < 150 ? '#FF8C00' : '#FF4D4D';

  return '<div style="position:relative;cursor:pointer;text-align:center;" class="city-hub">' +
    '<div style="position:absolute;top:-8px;left:-8px;width:' + glow + 'px;height:' + glow + 'px;border-radius:50%;background:radial-gradient(circle,' + color + '22 0%,transparent 70%);border:1px solid ' + color + '44;animation:hubPulse 3s ease-in-out infinite;"></div>' +
    '<div style="width:36px;height:36px;border-radius:50%;background:' + color + '20;border:2px solid ' + color + ';display:flex;align-items:center;justify-content:center;box-shadow:0 0 16px ' + color + '44;position:relative;z-index:1;">' +
      '<svg width="18" height="18" viewBox="0 0 48 48" fill="none">' +
        '<rect x="8" y="16" width="32" height="24" rx="2" fill="' + color + '40" stroke="' + color + '" stroke-width="2"/>' +
        '<path d="M6 16L24 8L42 16" stroke="' + color + '" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M24 8V16" stroke="' + color + '" stroke-width="1.5" stroke-linecap="round"/>' +
      '</svg>' +
    '</div>' +
    '<div style="margin-top:4px;font-size:9px;font-weight:700;color:' + color + ';text-shadow:0 0 6px ' + color + '66;white-space:nowrap;letter-spacing:0.5px;">' + cityName + '</div>' +
    '<div style="font-size:8px;color:#888;margin-top:1px;">' + boxCount + ' boxes</div>' +
    '<div style="display:inline-block;margin-top:2px;padding:1px 6px;border-radius:8px;font-size:7px;font-weight:600;background:' + aqiColor + '20;color:' + aqiColor + ';border:1px solid ' + aqiColor + '40;">AQI ' + aqi + '</div>' +
  '</div>';
}

export function createDriverIcon(color: string, name: string, status: string): string {
  const statusColor = status === 'online' ? '#00FF84' : status === 'busy' ? '#FFB800' : '#FF4D4D';
  return '<div style="position:relative;cursor:pointer;text-align:center;">' +
    '<div style="width:38px;height:38px;border-radius:50%;background:' + color + '15;border:2px solid ' + color + ';display:flex;align-items:center;justify-content:center;box-shadow:0 0 12px ' + color + '44;">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="2">' +
        '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>' +
        '<circle cx="12" cy="7" r="4"/>' +
      '</svg>' +
    '</div>' +
    '<div style="position:absolute;bottom:-1px;right:-1px;width:10px;height:10px;border-radius:50%;background:' + statusColor + ';border:2px solid #07111F;"></div>' +
    '<div style="margin-top:3px;font-size:8px;font-weight:600;color:' + color + ';white-space:nowrap;text-shadow:0 0 4px ' + color + '44;">' + name + '</div>' +
  '</div>';
}
