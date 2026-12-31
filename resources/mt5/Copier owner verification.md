# Jenvu Inc. — JX V4.09 owner verification

The H1 source and existing customer archive are preserved. The owner reports the previous demo check complete; the revised JX V4.09 build still needs compilation and attachment/error checks. Return the compiled, tested EX5 before customer download replacement.

1. Publish the receiver endpoints and register a demo MT5 PC/VPS IP on an active Ultra account.
2. Compile `JX V4.09.mq5` with the installed MetaEditor, using `Compile Copier.ps1` or F7. Require zero errors and inspect warnings. This sandbox does not have MetaEditor and cannot certify MQL compilation.
3. In MT5 Options → Expert Advisors, allow WebRequest for `https://jenvu.com`. Enable Algo Trading. Attach only to broker Gold XAUUSD M30, including XAUUSD/GOLD broker suffixes.
4. Inputs are private license, registered public IP and fixed lot (0 = balance sizing). At $2,500 and 0.01 step the order is 0.05; 1R closes 0.03 and leaves 0.02. Exact 70/30 is impossible at this lot step. Below the broker minimum, refuse the order, never round exposure upward.
5. Verify: wrong IP/key/MT5 account/plan/chart is refused; second IP allowed and third refused; only a fresh Terminal entry (120-second window) may execute. Price deviation greater than 0.25 initial R skips the entry. This safeguard can deliberately miss late or different-feed entries.
6. Verify partial closure once, broker SL never loosens, trailing one R behind, broker stop rejection and failed close retries, outage protection, manual netting position refusal, MT5 restart before/after submission and after partial closure. Ambiguous submission is consumed rather than retried to prevent duplication.
7. Use a USD-denominated demo account; other account currencies are refused until conversion is verified. Check Bot Usage balances, open positions, individual closed deals, profit, commission, swap and ON/OFF history against MT5. Deal timestamps use the broker's current UTC offset; historical DST changes require manual comparison. Deposits are not trading profit. Reports are MT5 telemetry, not independently broker-certified. Closed deals are sent in acknowledged batches of at most 50; test reconnection with a backlog.
8. Remove the EA/restart MT5 during an open demo trade: broker SL must remain, and the receiver must resume local risk protection. A disconnected or invalid license never opens new trades. Existing trades do not lose broker SL.
9. Distribute EX5 only after successful compilation and owned demo verification, and only inside a source-free customer ZIP. Never include MQ5/MQH, credentials or these owner files. Do not flip the release gate before testing. EX5 discourages casual editing but is not an absolute reverse-engineering guarantee.

Polling is two seconds, with a shared three-second state refresh; network, broker acceptance and feed differences affect execution. There is no guarantee of instant or identical fills or no missed trades. The receiver stores no broker login/password and includes no strategy implementation or webhook/Muse integration.

## Clear attachment warnings

The revised bot remains attached with English warnings and no new entries when configuration or verification fails; errors sound once per changed message. Check wrong pair, non-M30 chart, invalid IP/license and disabled WebRequest. On a supported USD Gold M30 chart, temporary connection failure retries while local protection remains active. Enable Algo Trading and sound in MT5. Audio playback depends on the MT5 terminal settings.
