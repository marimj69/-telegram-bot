# بوت Telegram الاحترافي

بوت Telegram متطور وقابل للتوسعة مبني بـ TypeScript وgrammY.

## Run & Operate

- `pnpm --filter @workspace/telegram-bot run dev` — تشغيل البوت (development + watch mode)
- `pnpm --filter @workspace/telegram-bot run typecheck` — التحقق من TypeScript
- Required env: `BOT_TOKEN` — توكن البوت من @BotFather

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Bot framework: grammY ^1.31
- Runtime: tsx (watch mode)

## Where things live

```
artifacts/telegram-bot/
├── src/
│   ├── index.ts          # Entry point — starts long polling
│   ├── bot.ts            # Bot assembly — registers middlewares & handlers
│   ├── config.ts         # Environment variables & constants
│   ├── types/
│   │   └── context.ts    # Custom BotContext (extend for sessions, DB, etc.)
│   ├── handlers/
│   │   ├── start.ts      # /start command
│   │   ├── help.ts       # /help command
│   │   └── ping.ts       # /ping command (latency check)
│   └── middlewares/
│       └── logger.ts     # Request/response logging
└── package.json
```

## Architecture decisions

- **grammY** chosen over Telegraf: better TypeScript support, active maintenance, modern API.
- **Custom BotContext** (`types/context.ts`) centralizes context extension — add session, DB, or user fields there.
- **Handlers as separate files** — each command in its own file under `handlers/` for clean separation.
- **Middlewares directory** — each cross-cutting concern (logging, auth, rate-limiting) goes here.
- **Long polling** (not webhooks) for simplicity in development; switchable to webhooks later.

## Product

بوت Telegram لإدارة المجموعات مع نظام حماية، ردود ذكية، رسائل دورية، كلمات مفتاحية، إدارة مشرفين، تحذيرات، مكافحة سبام، وإعدادات لكل مجموعة.

## User preferences

- لا frontend أو dashboard — البوت فقط.
- البناء مرحلة بمرحلة مع موافقة المستخدم قبل كل مرحلة.
- الكود احترافي وقابل للتوسعة.

## Gotchas

- لا تستخدم `ctx.updateType` في grammY — استخدم `Object.keys(ctx.update)` بدلاً منه.
- tsconfig يجب أن يحتوي على `"types": ["node"]` بدون extends من tsconfig.base.json (لأن base يستهدف DOM).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
