# soundboard

A lightweight, customizable web soundboard built with Deno and HTML5 Audio.

## How to Use

### Docker

```bash
docker run -d -p 8000:8000 -v $(pwd)/sounds:/app/public/sounds xelevate/soundboard:latest
```

### Podman

```bash
podman run -d -p 8000:8000 -v $(pwd)/sounds:/app/public/sounds:Z xelevate/soundboard:latest
```

### Local Development (with Deno)

```bash
# Run with live reload
deno task dev

# Run linting
deno task lint

# Run test suite
deno task test
```

## Persistent Storage

To persist uploaded sound files across container restarts, mount a host directory or named volume to `/app/public/sounds`:

```bash
docker run -d \
  -p 8000:8000 \
  -v /path/to/my_sounds:/app/public/sounds \
  xelevate/soundboard:latest
```

## Environment Variables

### Custom Styling

| Variable | Default | Description |
|---|---|---|
| `background_color` | `#023e8a` | Background color for the page |
| `font_color` | `#caf0f8` | Text and font color |
| `button_background_color` | `#0077b6` | Sound button and form background |
| `button_border_color` | `#00b4d8` | Border color for buttons and inputs |

### Audio Configuration

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8000` | HTTP port the server listens on |
| `MAX_AUDIO_DURATION` | `15` | Max allowed audio length in seconds for uploads |
| `MAX_CONCURRENT_AUDIO` | `1` | Max concurrent audio playback streams |
