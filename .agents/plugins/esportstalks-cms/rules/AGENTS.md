# EsportsTalks CMS MCP Guidelines

When managing EsportsTalks data via the `esportstalks-cms` MCP tools:

1. Call `list_games` first to get valid `gameSlug` values before creating or updating players, teams, or tournaments.
2. Always call `search_entities` before creating an org, team, player, creator, or tournament to avoid duplicates.
3. Call `get_entity_detail` (or `get_codex_entry` / `get_article`) before updating an existing record so existing fields are preserved.
4. For Battle Royale tournament standings with Placement Points (PP), use `save_overall_standings` with `placementPoints`, `elims`, `wwcd`, `matchesPlayed`, and `totalPoints`, or record lobby results with `record_br_match` and `recalculate_standings`.
5. Upload external images with `upload_image_from_url` (or `upload_image_base64`) first to store them on `cdn.esportstalks.com` before attaching URLs to records.
