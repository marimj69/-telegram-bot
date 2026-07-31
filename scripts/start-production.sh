#!/bin/bash
set -e

echo "🤖 Starting Telegram Bot..."
node artifacts/telegram-bot/dist/index.js &
BOT_PID=$!

# If bot crashes, log it but don't stop the API server
trap 'echo "Bot process ended"; kill $BOT_PID 2>/dev/null || true' EXIT

echo "🚀 Starting API Server..."
node --enable-source-maps artifacts/api-server/dist/index.mjs
