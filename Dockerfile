FROM denoland/deno:2.9.5

# The port that your application listens to.
ENV PORT=8000
EXPOSE 8000

WORKDIR /app

ENV background_color=#023e8a
ENV font_color=#caf0f8
ENV button_background_color=#0077b6
ENV button_border_color=#00b4d8
ENV MAX_AUDIO_DURATION=15
ENV MAX_CONCURRENT_AUDIO=1

# Upgrade base packages so the weekly rebuild picks up Debian security fixes.
RUN apt-get update && apt-get upgrade -y && rm -rf /var/lib/apt/lists/*

# Prepare workspace and permissions for deno user
RUN mkdir -p /app/public/sounds && chown -R deno:deno /app

# Non-root user provided by base image
USER deno

# Cache the dependencies layer
COPY --chown=deno:deno deno.json .
COPY --chown=deno:deno deno.lock* .
RUN deno install

# Copy application source
COPY --chown=deno:deno . .

# Compile and cache main entrypoint
RUN deno cache main.js

CMD ["run", "--allow-net", "--allow-read", "--allow-env", "--allow-write", "main.js"]
