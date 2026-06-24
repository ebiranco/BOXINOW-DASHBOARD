# BOXINOW Static Assets

This directory contains static image assets for the BOXINOW dashboard.

## AI Image Generation

**See [PROMPTS.md](./PROMPTS.md)** for ready-to-use AI image generation prompts for every asset below. Copy-paste into Midjourney, DALL-E 3, Stable Diffusion, or any AI image tool.

---

## Required Assets

### Logo
| File | Description | Size |
|------|-------------|------|
| `boxinow-logo.png` | Main logo (white/cyan, dark BG) | 512×128 |
| `boxinow-logo-icon.png` | Box icon only (favicon) | 256×256 |
| `boxinow-logo-dark.png` | Logo for light backgrounds | 512×128 |

### Avatars
| File | Description | Size |
|------|-------------|------|
| `avatars/admin.png` | Admin silhouette (cyan ring) | 256×256 |
| `avatars/driver.png` | Driver silhouette (green ring) | 256×256 |
| `avatars/operator.png` | Operator silhouette (amber ring) | 256×256 |

### Box Status Icons
| File | Description | Size |
|------|-------------|------|
| `boxes/box-active.png` | Active box (cyan glow) | 128×128 |
| `boxes/box-idle.png` | Idle box (amber glow) | 128×128 |
| `boxes/box-offline.png` | Offline box (red, dim) | 128×128 |

### Placeholder Images
| File | Description | Size |
|------|-------------|------|
| `placeholder/ad-default.png` | Ad banner placeholder | 600×400 |
| `placeholder/restaurant-default.png` | Restaurant card placeholder | 400×400 |
| `placeholder/order-default.png` | Order card placeholder | 400×300 |

### Utility Icons
| File | Description | Size |
|------|-------------|------|
| `icons/temperature.png` | Thermometer (cyan fill) | 64×64 |
| `icons/battery.png` | Battery level (green bars) | 64×64 |
| `icons/speed.png` | Speedometer (cyan needle) | 64×64 |
| `icons/gps.png` | GPS pin (cyan, radar rings) | 64×64 |
| `icons/signal.png` | Signal arcs (cyan) | 64×64 |
| `icons/box-small.png` | Tiny box (for tables) | 32×32 |

### Hero/Branding (Bonus)
| File | Description | Size |
|------|-------------|------|
| `hero-dashboard-preview.png` | Dashboard panorama | 1920×600 |
| `hero-iot-devices.png` | IoT device showcase | 1200×600 |
| `hero-map-overlay.png` | Map system preview | 1200×600 |

---

## Design System Colors

All assets must use the BOXINOW palette:

| Token | Hex | Usage |
|-------|-----|-------|
| Background | `#07111F` | Page background |
| Panels | `#0D1B2A` | Card/panel backgrounds |
| Cards | `#132238` | Elevated card surfaces |
| Primary | `#00D4FF` | Main accent, CTAs, active states |
| Secondary | `#00FFA3` | Success indicators, secondary actions |
| Warning | `#FFB800` | Alerts, idle states |
| Danger | `#FF4D4D` | Errors, offline states |
| Success | `#00FF84` | Online, confirmed, delivered |

---

## Production Notes

- Use **transparent PNGs** for overlay icons
- Keep file sizes **under 100KB** for dashboard performance
- Prefer **SVG** for simple geometric icons (temperature, battery, speed, GPS)
- Export at **2x resolution** for retina displays
- All assets must look correct on `#07111F` background
