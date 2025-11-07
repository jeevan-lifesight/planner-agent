# Scenario Chat Planner

A production-ready Next.js application for creating forecasting scenarios through natural language chat. This app allows users to interact with an AI to plan marketing budgets and optimize channel allocations.

## Features

- **Natural Language Processing**: Chat with AI to create scenarios using plain English
- **Dynamic Channel Management**: Automatically fetches available channels from the API
- **Risk Profile Management**: Support for aggressive, moderate, conservative, and manual risk profiles
- **Flexible Period Selection**: Support for various time periods (month, quarter, custom ranges)
- **Real-time Validation**: Interactive clarification forms for missing parameters
- **Visual Results**: Tables and charts showing scenario comparisons
- **Channel Overrides**: Manual per-channel constraints and inclusions/exclusions

## Tech Stack

- **Frontend**: Next.js 14+ (App Router), TypeScript, TailwindCSS
- **UI Components**: shadcn/ui, lucide-react
- **Charts**: Recharts
- **Validation**: Zod
- **HTTP Client**: Axios
- **Testing**: Vitest, Testing Library
- **AI**: OpenAI (function-calling / JSON mode)

## Environment Variables

Create a `.env.local` file with the following variables:

```env
# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Planning API Configuration
PLANNING_API_BASE=https://your-planning-api-base-url.com

# Optional Default MMM Request ID
OPTIONAL_DEFAULT_MMM_REQUEST_ID=5384202129244160

# Channel Key Strategy
CHANNEL_KEY_STRATEGY=auto

# Channel Key Overrides (JSON map for specific field name mappings)
CHANNEL_KEY_OVERRIDES_JSON={"Google":"Google_spend","Meta":"facebook_spend","Microsoft Ads":"microsoft_ads_spend"}
```

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables
4. Run the development server:
   ```bash
   npm run dev
   ```

## Usage

1. **Start a Chat**: Type natural language requests like:
   - "Conservative Q3 2024 €150k; exclude Outbrain"
   - "Last two months aggressive €250k; focus Google + FB"

2. **Provide Clarifications**: If needed, the app will prompt for missing information

3. **View Results**: See tables and charts comparing current, default optimized, and scenario budgets

## API Endpoints

- `POST /api/nl/parse` - Parse natural language into structured intent
- `POST /api/scenario/apply` - Apply scenario with validation and optimization

## Testing

Run tests with:
```bash
npm test
```

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   └── page.tsx           # Main page
├── components/            # React components
│   ├── ui/               # shadcn/ui components
│   ├── ChatPane.tsx      # Chat interface
│   ├── ParamTray.tsx     # Parameter display
│   ├── ClarificationForm.tsx # Form for missing params
│   └── ScenarioView.tsx  # Results display
├── lib/                  # Core utilities
│   ├── types.ts          # TypeScript types
│   ├── validation.ts     # Zod schemas
│   ├── dates.ts          # Date utilities
│   └── utils.ts          # General utilities
└── server/               # Server-side logic
    ├── adapter.ts        # API adapter
    └── nl.ts            # Natural language processing
```

## Business Rules

### Risk Profiles
- **Aggressive**: low=0.01, high=4.99
- **Moderate**: low=0.50, high=2.00
- **Conservative**: low=0.75, high=1.50
- **Manual**: per-channel user-provided constraints

### Period Mapping
- month → "month"
- two_months → "two months"
- quarter → "quarter"
- six_months → "six months"
- nine_months → "nine months"
- twelve_months → "twelve months"

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT
