# Cypher X GapFinder

Research a product idea from a local dashboard or a NitroStack MCP client. GapFinder searches for competitors, compares their products, highlights gaps to investigate and produces a report with source excerpts. There is no login or account database.

## Windows quick start

Install Git and Node.js 24 with npm. Open **Command Prompt** and run the following command once. Git creates the folder and stops if it already contains files.

```bat
git clone https://github.com/Aditya201206/Gapfinder.git C:\GapFinder && C:\GapFinder\start-windows.cmd
```

Open http://127.0.0.1:4173 and select **Try sample report**. The first launch installs dependencies, builds the app and creates a blank local `.env` from the template if needed. Keep the terminal open. Stop with Ctrl+C. Double-click `start-windows.cmd` to reopen. After pulling updates, run `npm run setup` again.

## Other platforms or an existing checkout

Run these commands from the repository root with Node.js 24 and npm.

```sh
npm run setup
npm run web
```

Use the files in the current Git checkout. The older ZIP in the repository is a previous snapshot.

## Demo and live research

**Try sample report** uses a fixed interview coaching idea and two fictional products. It runs offline after installation. It ignores the form, spends no API credits and labels the result as a demo.

**Run research** uses the idea in the form and optional industry, region and audience. To enable it, open the root `.env` file locally or copy `.env.example` if it is missing. Set both keys and restart the server.

| Variable | Purpose |
| --- | --- |
| GEMINI_API_KEY | [Google AI Studio](https://aistudio.google.com/apikey) for analysis |
| TAVILY_API_KEY | [Tavily](https://app.tavily.com/) for web searches |
| GEMINI_MODEL | Optional model override. Defaults to gemini-3.5-flash-lite. Choose a model with structured JSON support. |
| GAPFINDER_PORT | Optional local port. Defaults to 4173. |

Keep keys private. Never add them to Git or frontend code. Live runs send research inputs and search excerpts to Gemini and queries to Tavily. Both providers may charge for usage. The dashboard listens on the local computer only. Do not expose this no-login server to the public internet.

## Working with reports

- **History** stores successful reports in local browser storage. Select **Save project** to pin one in **Saved**. **Unsave** removes the pin. The trash button deletes a report after confirmation.
- **Edit idea** reopens the inputs. **Run again** creates a new report and keeps the old one.
- **JSON** downloads the original inputs, evidence, stage details and analysis. **Print / PDF** opens your browser's print dialog. Choose Save as PDF to create a document.
- Use the same browser profile, hostname and port to reopen your history. Clearing site data removes it. Anyone using the same browser profile can read it. Download important reports before clearing storage.

## How the seven stages work

1. Gemini identifies the problem, audience, value proposition and search terms.
2. Tavily returns search results. Gemini selects up to three competitors by result index. Code retains the original URLs.
3. Each profile includes search excerpts and links. Price and feature phrases must appear in the captured excerpts. Missing prices display as Unknown.
4. A comparison table uses the profile fields directly. The app does not infer market share from search order.
5. Gemini proposes gaps and experiments. Check whether competitors already meet those needs.
6. The innovation score is the rounded arithmetic mean of four AI estimates from 0 to 100 for uniqueness, timing, defensibility and feasibility.
7. The report combines findings, risks and suggested experiments.

Search snippets can be stale or incomplete. A matching phrase can still lack context. Check original pages before citing claims. Scores and market gaps are hypotheses. Missing credentials, failed provider calls and empty discovery stop the run instead of substituting sample data.

## MCP and development

After setup, run `node dist/index.js` from the repository root as the stdio server. For NitroStack development use `npm run dev`. The standalone dashboard uses `npm run web`.

The main MCP tool is `run_competitive_research`. A sample input is below.

```json
{
  "idea": "A voice interview coach for students practising on slow mobile connections",
  "industry": "Education",
  "geography": "India",
  "targetAudience": "University students"
}
```

The individual tools are `understand_idea`, `discover_competitors`, `extract_competitor_profiles`, `compare_competitors`, `market_gap_analysis`, `innovation_scoring` and `generate_report`. Pass outputs from prior steps according to each tool's input schema. The dashboard streams progress. The MCP tool returns stage statuses with its result.

## Verification

| Command | Checks |
| --- | --- |
| npm run build | TypeScript server and static Next.js dashboard and widgets |
| npm test | Offline pipeline, error handling, evidence filtering, web endpoints, MCP and intercepted provider requests |
| npm run test:live | Sends a sample idea to real providers and checks for a report with sources. Requires both keys and may consume credits. |
| python tests/browser.py | Built dashboard, saved history, downloads, print rendering, mobile width and five widgets with sample tool payloads |

For optional browser tests install Python Playwright with `python -m pip install playwright` and `python -m playwright install chromium`. Use `CHROMIUM_PATH` for a custom executable. The test starts its own local server on port 4179.

The [architecture document](competitive-research-assistant-architecture.md) describes the broader original proposal. This build keeps projects in the browser and requires no sign-in.

MIT License. Originally built for the NitroStack MCP Hackathon.
