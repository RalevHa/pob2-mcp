# สรุปฟังก์ชันทั้งหมดของ pob2-mcp

ข้อมูล ณ 26 ธ.ค. 2026: Path of Building 2 `0.28.1`, passive tree 1.0 วิธีติดตั้งและคำอธิบายภาษาอังกฤษอยู่ใน [README](README.md)

## มีอะไรบ้าง

| ส่วน | ใช้ทำอะไร | ใช้ผ่าน |
|---|---|---|
| [86 tools](#tools-ทั้ง-86-ตัว) | อ่าน แก้ คำนวณ และหาของให้บิลด์ PoE2 ด้วยเครื่องคำนวณจริงของ PoB | คุยกับ Claude |
| [เว็บลองของ](#เว็บลองของ) | วางไอเทมแล้วเห็นว่าแรงขึ้นไหม และจับเวลาแมพ | เบราว์เซอร์ ไม่ต้องใช้ AI |
| [Plugin](#plugin-ของ-claude-code) | งานยาวหลายขั้น เช่น ทำไกด์ ปรับตัวละคร หรือตีราคาของ | คำสั่ง `/pob2:...` |

## อยากทำอะไร พิมพ์แบบไหน

| อยากรู้ | ตัวอย่างที่พิมพ์กับ Claude | tool ที่ทำงาน |
|---|---|---|
| บิลด์มีปัญหาอะไร | "ตรวจบิลด์ MyMonk ให้หน่อย" | `lua_load_build`, `validate_build`, `analyze_defenses` |
| ของชิ้นนี้ดีกว่าไหม | "เทียบถุงมือนี้กับที่ใส่อยู่" แล้ววางข้อความไอเทม | `add_item`, `lua_get_stats` |
| ซื้ออะไรดี | "งบ 10 divine หาแหวนที่ดีกว่าให้หน่อย" | `trade_query_options`, `find_upgrades` |
| แต้มถัดไปลงไหน | "เลเวลหน้าลง passive ตรงไหนคุ้มสุด" | `set_main_skill`, `get_passive_upgrades` |
| ใส่ support อะไรดี | "จัดอันดับ support ของสกิลหลักให้หน่อย" | `suggest_supports` |
| สกิลหรือม็อดนี้ทำงานยังไง | "Glory ได้จากอะไรบ้าง" | `lookup_game_data` |
| PoB นับผลนี้ไหม | "ม็อดนี้ PoB คิดให้หรือเปล่า" | `check_model_coverage` |

## Tools ทั้ง 86 ตัว

ชื่อตัวหนาในช่อง "ค่าที่ใส่" คือค่าที่ต้องใส่ ที่เหลือไม่ใส่ก็ได้

### 1. เปิด โหลด และเซฟบิลด์ (10)

ทำงานกับสำเนาในหน่วยความจำ ไฟล์ของคุณไม่เปลี่ยนจนกว่าจะสั่ง `lua_save_build`

| Tool | ทำอะไร | ค่าที่ใส่ |
|---|---|---|
| `list_builds` | รายชื่อไฟล์บิลด์ทั้งหมดในโฟลเดอร์ PoB รวมโฟลเดอร์ย่อย | ไม่มี |
| `lua_load_build` | โหลดบิลด์เข้าเครื่องคำนวณ แล้วสรุป Life, DPS, EHP, ต้านทาน และปัญหาหลักให้ทันที | **`build_name`** |
| `import_build` | นำเข้าจากโค้ด PoB หรือลิงก์ pobb.in กับ pastebin ใส่ `save_as` ถ้าอยากเซฟลงโฟลเดอร์ด้วย | **`source`**, `save_as`, `overwrite` |
| `lua_new_build` | สร้างบิลด์เปล่าจากคลาสและ ascendancy รองรับ Shadow กับ Duelist ของ 1.0 | **`class_name`**, `ascendancy` |
| `lua_reload_build` | โหลดไฟล์เดิมใหม่ หลังคุณเซฟใน PoB | `build_name` |
| `lua_save_build` | เซฟสิ่งที่แก้ลงไฟล์ จะทับไฟล์เดิมต่อเมื่อใส่ `overwrite: true` และสำรองไฟล์เก่าไว้ก่อน | **`build_name`**, `overwrite` |
| `lua_get_build_info` | บิลด์ที่โหลดอยู่คือตัวไหน เลเวล คลาส และเวอร์ชันผัง | ไม่มี |
| `encode_build_code` | แปลงไฟล์บิลด์เป็นโค้ด PoB สำหรับส่งให้คนอื่น | **`build_name`** |
| `lua_start` | เปิดเครื่องคำนวณ ปกติไม่ต้องสั่งเอง เพราะตัวอื่นเปิดให้ | ไม่มี |
| `lua_stop` | ปิดเครื่องคำนวณและคืนหน่วยความจำ | ไม่มี |

### 2. ดูค่าและตรวจบิลด์ (10)

ตัวเลขและคำเตือนทั้งหมดมาจาก PoB เอง ไม่มีเกณฑ์ที่เราตั้งเพิ่ม

| Tool | ทำอะไร | ค่าที่ใส่ |
|---|---|---|
| `lua_get_stats` | ค่าที่คำนวณแล้ว เลือกดูเฉพาะโจมตี ป้องกัน หรือทั้งหมด ใส่ `breakdown` กับ `group_index` เพื่อแยกทุกส่วนของสกิลหนึ่งกลุ่ม | `category`, `breakdown`, `group_index` |
| `analyze_build` | สรุปทั้งไฟล์ในครั้งเดียว: ค่า สกิล ของ config ผัง และปัญหา | **`build_name`** |
| `get_build_stats` | อ่านค่าที่ PoB บันทึกไว้ในไฟล์ ไม่คำนวณใหม่ | **`build_name`** |
| `analyze_defenses` | EHP, Life, Energy Shield, เกราะ, หลบ, บล็อก, ต้านทาน และรับดาเมจแต่ละธาตุได้สูงสุดเท่าไร | `build_name` |
| `validate_build` | สิ่งที่ผิดในบิลด์ เช่น ค่าพลังไม่พอ Spirit ติดลบ หรือใช้แต้มเกิน | `build_name` |
| `get_build_issues` | รายการปัญหาชุดเดียวกับ `validate_build` แบบสั้น บวกช่องที่ยังว่าง | ไม่มี |
| `check_model_coverage` | ตรวจทีละบรรทัดว่า PoB นับผลของไอเทม passive และเจมบรรทัดไหนบ้าง ใช้ก่อนเชื่อตัวเลขของของแปลกๆ | `item_text`, `nodes`, `gems`, `build` |
| `compare_builds` | เทียบสองบิลด์: เลเวล Life, ES, EHP, DPS และต้านทาน | **`build1`**, **`build2`** |
| `compare_trees` | passive ของสองบิลด์ต่างกันตรงไหน | **`build1`**, **`build2`** |
| `export_build_summary` | สรุปบิลด์เป็น markdown สำหรับโพสต์ใน Reddit หรือ Discord | ไม่มี |

### 3. ของที่ใส่ (4)

ข้อความไอเทมใช้แบบที่ก๊อปจากเกมได้เลย (Ctrl+C)

| Tool | ทำอะไร | ค่าที่ใส่ |
|---|---|---|
| `get_equipped_items` | ของที่ใส่อยู่ทุกช่อง พร้อมทุกบรรทัด | ไม่มี |
| `add_item` | ใส่ไอเทมในช่องที่ระบุแทนชิ้นเดิม ใส่ jewel ลงช่องบนผังได้ด้วย `Jewel <node id>` | **`item_text`**, **`slot_name`** |
| `add_multiple_items` | ใส่หลายชิ้นพร้อมกัน ถ้ามีชิ้นไหนผิด จะไม่ใส่เลยสักชิ้น | **`items`** |
| `toggle_flask` | เปิดหรือปิดขวดยาและ charm ในการคำนวณ | **`slot`**, **`active`** |

### 4. สกิลและเจม (14)

ใช้ `get_skill_setup` ก่อน เพื่อดูเลขกลุ่ม (`group_index`)

| Tool | ทำอะไร | ค่าที่ใส่ |
|---|---|---|
| `get_skill_setup` | กลุ่มสกิลทั้งหมดและเจมข้างใน ใส่ `main_only: false` เพื่อดูครบทุกกลุ่ม | `main_only` |
| `analyze_skills` | support แต่ละเม็ดใช้กับสกิลในกลุ่มได้จริงไหม ตามกฎของ PoB | ไม่มี |
| `suggest_supports` | จัดอันดับ support ที่ใส่เพิ่มได้ โดยใส่แล้ววัดจริงทีละเม็ด (บิลด์ทดสอบมีตัวเลือก 296 เม็ด ใช้ราว 4 วินาที) | **`group_index`**, `count` |
| `set_main_skill` | เลือกสกิลหลักที่ใช้คิด DPS รวมถึงส่วนย่อยของสกิล และสกิลของ minion | **`group_index`**, `active_skill_index`, `skill_part`, `minion_skill`, `minion_stat_set` |
| `setup_skill_with_gems` | สร้างสกิลพร้อม support ทั้งชุดในครั้งเดียว | **`label`**, **`active_gem`**, **`support_gems`**, `slot` |
| `create_socket_group` | สร้างกลุ่มสกิลเปล่า | **`label`**, `slot`, `enabled` |
| `add_gem` | เพิ่มเจมในกลุ่ม ถ้าพิมพ์ชื่อผิดจะเสนอชื่อที่ใกล้เคียง | **`group_index`**, **`gem_name`**, `level`, `quality`, `enabled` |
| `remove_gem` | เอาเจมออก 1 เม็ด | **`group_index`**, **`gem_index`** |
| `remove_skill` | ลบทั้งกลุ่ม | **`group_index`** |
| `toggle_gem` | เปิดหรือปิดเจม 1 เม็ด ใช้ดูว่าเม็ดนั้นให้อะไร | **`group_index`**, **`gem_index`**, **`enabled`** |
| `toggle_socket_group` | เปิดหรือปิดทั้งกลุ่ม เช่น ปิด aura เพื่อดูผล | **`group_index`**, **`enabled`** |
| `set_gem_level` | ตั้งเลเวลเจม | **`group_index`**, **`gem_index`**, **`level`** |
| `set_gem_quality` | ตั้ง quality เจม | **`group_index`**, **`gem_index`**, **`quality`**, `quality_type` |
| `set_gem_corruption` | ตั้งสถานะ corrupt รวมถึง +1 และ -1 เลเวล | **`state`**, `group_index`, `gem_index` |

### 5. Passive tree (9)

ข้อมูลผัง 1.0 มาจาก PoB 0.28.1

| Tool | ทำอะไร | ค่าที่ใส่ |
|---|---|---|
| `lua_get_tree` | แต้มที่ลงไว้ในบิลด์ที่โหลด | `include_node_ids` |
| `search_tree_nodes` | ค้นจุดจากชื่อหรือค่า และบอกระยะเป็นแต้ม | `query`, `ascendancy`, `from`, `node_type`, `limit` |
| `get_nearby_nodes` | notable และ keystone ที่อยู่ใกล้ผังของคุณ | `build_name`, `max_distance`, `filter` |
| `find_path_to_node` | ทางสั้นที่สุดไปยังจุดที่ต้องการ ใช้กี่แต้ม | `build_name`, **`target_node_id`**, `show_alternatives` |
| `update_tree_delta` | เพิ่มหรือถอนแต้ม และเติมจุดระหว่างทางให้เอง ปลอดภัยกว่า `lua_set_tree` | `add_nodes`, `remove_nodes` |
| `lua_set_tree` | ตั้งผังใหม่ทั้งหมด จุดที่ไม่ต่อกับจุดเริ่มจะถูกตัดออกโดยไม่เตือน | **`nodes`**, `classId`, `ascendClassId` |
| `set_tree_state` | กำหนดแต้มเฉพาะชุดอาวุธ และเลือก Str, Dex หรือ Int ให้จุด Attribute | `weapon_set_nodes`, `attribute_choices` |
| `get_passive_upgrades` | วัดทุกจุดในระยะ 6 แต้ม แล้วจัดอันดับตามผลที่ได้ต่อแต้ม ต้องตั้งสกิลหลักที่มีดาเมจก่อน ไม่งั้นจะได้ 0 | `focus`, `max_results`, `include_ascendancy` |
| `get_node_power` | จัดอันดับจุดตามค่าที่เลือก 1 ถึง 3 ค่า และหาการย้ายแต้มที่ดีที่สุดโดยไม่ใช้แต้มเพิ่ม ใช้ราว 13 วินาทีที่ระยะ 3 แต้ม | `stats`, `max_loss`, `clear_group`, `protect_for`, `max_distance`, `loadout`, `level` และอีก 9 ตัว |

**`get_node_power` แบบละเอียด:** นอกจากอันดับจุดแล้ว มันบอกว่าแต้มไหนเป็นแค่ทางผ่าน และเสนอการย้ายแต้มที่ทำได้จริง โดยจุดทุกจุดยังต่อกัน ใช้แต้มไม่เกินเดิม ค่าพลังยังพอ และค่าอื่นไม่ลดเกิน `max_loss` กันจุดที่ไม่อยากให้ย้ายด้วย `keep`

### 6. ผังหลายแบบ ชุดของ และ loadout (8)

ไว้เก็บหลายแผนในไฟล์เดียว เช่น ชุดบอสกับชุดฟาร์ม

| Tool | ทำอะไร | ค่าที่ใส่ |
|---|---|---|
| `list_specs` | ผังทั้งหมดในบิลด์ | ไม่มี |
| `select_spec` | สลับผัง | **`index`** |
| `create_spec` | สร้างผังใหม่ หรือคัดลอกจากผังเดิม | `title`, `copyFrom`, `activate` |
| `rename_spec` | เปลี่ยนชื่อผัง | **`index`**, **`title`** |
| `delete_spec` | ลบผัง ลบอันที่ใช้อยู่หรืออันสุดท้ายไม่ได้ | **`index`** |
| `list_item_sets` | ชุดของทั้งหมด | ไม่มี |
| `select_item_set` | สลับชุดของ | **`id`** |
| `manage_sets` | สร้าง คัดลอก เปลี่ยนชื่อ หรือสลับชุดของ ชุดสกิล และชุด config ส่วน loadout ดูและสลับได้อย่างเดียว | **`set_type`**, **`action`**, `id`, `title`, `use_second_weapon_set` |

### 7. ตั้งค่าการคำนวณ (7)

ตรงกับแท็บ Configuration ของ PoB

| Tool | ทำอะไร | ค่าที่ใส่ |
|---|---|---|
| `get_config` | ตัวเลือกทั้งหมดและค่าปัจจุบัน | ไม่มี |
| `set_config` | เปลี่ยน 1 ตัวเลือกแล้วคำนวณใหม่ เช่น `enemyIsBoss` | **`config_name`**, **`value`** |
| `set_enemy_stats` | ตั้งเลเวล ต้านทาน เกราะ และหลบของศัตรู แล้วบอกว่า DPS เปลี่ยนเท่าไร | `level`, `fire_resist`, `cold_resist`, `lightning_resist`, `chaos_resist`, `armor`, `evasion` |
| `set_character_level` | ตั้งเลเวลตัวละคร | **`level`** |
| `save_config_preset` | เก็บค่าที่ตั้งไว้เป็นชุด | **`name`** |
| `load_config_preset` | ใช้ชุดที่เก็บไว้กับบิลด์ไหนก็ได้ ตัวเลือกที่ชุดนั้นไม่มีจะกลับเป็นค่าเริ่มต้น | **`name`** |
| `list_config_presets` | ชุดที่เก็บไว้ | ไม่มี |

### 8. ค้นข้อมูลเกม (3)

อ่านจากข้อมูลใน PoB ไม่ต้องโหลดบิลด์

| Tool | ทำอะไร | ค่าที่ใส่ |
|---|---|---|
| `lookup_game_data` | ค้นเจม unique passive ม็อด essence ฐานไอเทม และตัวเลือก config (ดูโหมดด้านล่าง) | **`mode`**, `query`, `gem_level`, `gem_quality`, `slot`, `level`, `kind`, `max_results` |
| `list_gems` | รายชื่อเจมจริงของ PoE2 กรองตามชนิด แท็ก หรือประเภทสกิล | `type`, `search`, `tag`, `skill_type`, `max_results`, `dedupe_by_name` |
| `get_classes` | คลาสและ ascendancy ทั้งหมด พร้อมเลข id | ไม่มี |

**โหมดของ `lookup_game_data`:**

| `mode` | ได้อะไร |
|---|---|
| `gem` | ค่าของเจมตามเลเวลและ quality, ค่าใช้, cooldown และ support ที่ใช้ได้ |
| `unique` | unique ที่ชื่อหรือม็อดมีคำที่ค้น ถ้าเจอชิ้นเดียวจะให้ข้อความเต็มสำหรับ `add_item` |
| `mechanic` | ทุกบรรทัดในเกมที่มีคำนั้น จากเจม unique passive ม็อด essence และฐานไอเทม |
| `base` | ฐานไอเทมของช่องหนึ่ง ต้องใส่ `slot` เช่น `Dagger` |
| `config` | ตัวเลือกในแท็บ Configuration |

### 9. สำรอง โน้ต และติดตามไฟล์ (10)

ไฟล์สำรองอยู่ในโฟลเดอร์ state ไม่ปนกับรายชื่อบิลด์ใน PoB

| Tool | ทำอะไร | ค่าที่ใส่ |
|---|---|---|
| `snapshot_build` | ถ่ายสำเนาบิลด์พร้อมแท็กและคำอธิบาย | **`build_name`**, `description`, `tag` |
| `list_snapshots` | สำเนาทั้งหมดของบิลด์ | **`build_name`**, `limit`, `tag_filter` |
| `restore_snapshot` | ย้อนกลับไปสำเนาเก่า โดยสำรองไฟล์ปัจจุบันก่อนเสมอ | **`build_name`**, **`snapshot_id`**, `backup_current` |
| `export_build` | คัดลอกไฟล์บิลด์ออก ใส่โน้ตเพิ่มได้ | **`build_name`**, **`output_name`**, `output_directory`, `overwrite`, `notes` |
| `get_build_notes` | อ่านโน้ตในบิลด์ | **`build_name`** |
| `set_build_notes` | เขียนโน้ตทับของเดิม และสำรองไฟล์ก่อน | **`build_name`**, **`notes`** |
| `start_watching` | เริ่มจดว่าไฟล์บิลด์ไหนเปลี่ยน | ไม่มี |
| `stop_watching` | หยุดจด | ไม่มี |
| `watch_status` | กำลังจดอยู่ไหม | ไม่มี |
| `get_recent_changes` | ไฟล์ที่เพิ่งเปลี่ยน | `limit` |

### 10. ตลาดและราคา (7)

ค้นห่างกันอย่างน้อย 45 วินาที และไม่เกิน 7 ครั้งใน 5 นาที โปรแกรมรอให้เอง

| Tool | ทำอะไร | ค่าที่ใส่ |
|---|---|---|
| `find_upgrades` | หาของที่ดีกว่าสำหรับ 1 ช่อง แล้วให้ PoB วัดทุกชิ้นกับบิลด์ของคุณ (ดูรายละเอียดด้านล่าง) | **`slot`**, `sort_stats`, `required_mods`, `max_price`, `currency`, `max_level`, `min_empty_rune_sockets` และอีก 13 ตัว |
| `trade_query_options` | ช่องนั้นค้นด้วยค่าอะไรได้บ้าง ใช้ก่อน `find_upgrades` | **`slot`** |
| `search_trade_items` | ค้นตลาดเองตามชื่อ ฐาน ราคา และม็อด เรียงจากถูกสุด แสดงได้ไม่เกิน 10 ชิ้น | **`league`**, `item_name`, `item_type`, `min_price`, `max_price`, `price_currency`, `item_rarity` และอีก 5 ตัว |
| `search_stats` | หา id ของม็อดสำหรับใส่ใน `search_trade_items` | **`query`**, `limit` |
| `get_item_price` | เช็คราคาจากชื่อ ของที่ขายใน Currency Exchange ใช้ราคา poe.ninja นอกนั้นใช้เว็บเทรด | **`item_name`**, `league`, `item_type`, `rarity` |
| `get_currency_rates` | อัตราแลกเงินจาก poe.ninja เก็บไว้ใช้ซ้ำไม่เกิน 60 นาที | **`league`** |
| `get_leagues` | ชื่อลีกทั้งหมด และลีกที่ใช้เป็นค่าเริ่มต้น | ไม่มี |

**`find_upgrades` แบบละเอียด:**

1. PoB สร้างคำค้นแบบถ่วงน้ำหนักจากบิลด์ของคุณ ค่าเริ่มต้นคือ Full DPS 1 ส่วน และ EHP 0.5 ส่วน เปลี่ยนได้ด้วย `sort_stats`
2. โปรแกรมค้นเว็บเทรดไม่เกิน 2 ครั้งต่อการเรียก และใช้เวลารวมไม่เกิน 90 วินาที
3. PoB ใส่ของทุกชิ้นลงบิลด์แล้วคำนวณ จากนั้นตัดชิ้นที่เกิน `max_price` และเรียงตาม `rank_by`
4. แต่ละชิ้นบอกค่าที่เปลี่ยน ราคา และลิงก์หรือข้อความสำหรับซื้อ

ค่าที่ใช้บ่อย: `status: securable` คือซื้อได้ทันที (Instant Buyout), `required_mods` คือม็อดที่ต้องมี, `rune_behaviour: copy` คือคิดเหมือนใส่รูนเดิม และ `link_only: true` คือขอแค่ลิงก์ ไม่ค้นจริง

การค้นแบบนี้ต้องมีคุกกี้ `POESESSID` ในไฟล์ `.env` ถ้าไม่มี จะได้ลิงก์ไปเปิดเองในเบราว์เซอร์แทน

### 11. แผนเลเวลและไกด์ (4)

แผนคือไฟล์ `plan.json` ที่เก็บบิลด์ทีละช่วง ใช้ตอนทำไกด์หรือปรับตัวละคร

| Tool | ทำอะไร | ค่าที่ใส่ |
|---|---|---|
| `plan_leveling` | แนวทางเก็บเลเวล 6 act ของ 1.0: บอส เลเวลโซน ช่วงทำ Trial และลำดับ passive | `build_name`, `class_name`, `main_skill`, `ascendancy` |
| `plan_from_build` | อ่านบิลด์ของผู้เล่นเป็นแผน รวมถึงรางวัลเควสต์ที่เลือกไว้ ต้องเริ่ม run ด้วย `guide_run` และ `pob2-run-log init` ก่อน | **`run_folder`**, `build_name`, `import_code`, `loadout`, `tree`, `main_group`, `buffs_on` และอีก 3 ตัว |
| `guide_run` | เริ่มหรือทำต่อ run ของไกด์ ตรวจแผน และอ่านแผนทีละส่วน | `new_run`, `resume`, `validate`, `stages`, `view` |
| `compile_plan` | รวมแผนหลายช่วงเป็นไฟล์ PoB เดียว และวัดทุกช่วง ใส่ `measure_only: true` ถ้าอยากวัดโดยไม่เขียนลงโฟลเดอร์บิลด์ | **`plan_path`**, `build_name`, `first_free`, `draft_name`, `remove_draft`, `read_back`, `adopt` และอีก 5 ตัว |

## เว็บลองของ

อยู่ในโฟลเดอร์ [`web/`](web) เป็นหน้าภาษาไทยที่รันในเครื่องคุณเอง ดับเบิลคลิก `web/start.cmd` หรือรัน `node web/server.mjs` แล้วเปิด `http://127.0.0.1:4318`

**แท็บ "ลองของ"**

- วางข้อความไอเทมแล้วกดครั้งเดียว เว็บลองให้ทุกช่องที่ใส่ได้ เช่น แหวนทั้งสองช่อง
- แสดงดาเมจบอส ดาเมจมอน EHP และมานาต่อการฆ่าที่เปลี่ยนไป กดดูค่าทั้ง 20 ค่าได้
- เตือนเมื่อต้านทานต่ำกว่า 75%, Str/Dex/Int ไม่พอ, ใช้มานาเพิ่มตั้งแต่ 3% หรือบรรทัด Darkness, Glory และ Shade หายไป
- คิดเหมือนใส่รูน quality 20% catalyst และ anoint เหมือนชิ้นเดิมให้ จะได้เทียบกันแฟร์ ปิดได้
- เก็บชิ้นที่ชอบไว้ แล้วลองชิ้นต่อไปทับ เพื่อดูผลรวมทั้งชุด
- เลือกบิลด์จากโฟลเดอร์ PoB หรือวางโค้ด PoB ถ้าไม่เลือก จะใช้อันที่ใหม่ที่สุด

**แท็บ "แมพ"**

- อ่าน log ของเกม แล้วบอกเวลาต่อแมพ เวลาใน hideout และจำนวนครั้งที่ตาย
- จดเองได้ว่าฟาร์มแบบไหน และ XP ก่อนกับหลังจบ เพื่อเทียบ XP ต่อชั่วโมงของแต่ละแบบ

**ข้อจำกัดของเว็บ**

- ใช้ได้เฉพาะ Acolyte of Chayula ที่ใช้ Shadow Assault กับ Blade of Night
- ยังไม่รองรับ jewel, passive และการค้นตลาด
- PoB ไม่นับเงา (Shade) เว็บจึงบวกเอง: ความเร็วตี x (ดาเมจตัวเอง + จำนวนเงา x ดาเมจ Shade Dash)
- PoB ไม่คำนวณเวลารอ Eclipse เว็บจึงบอกได้แค่ว่าบรรทัดที่เกี่ยวข้องเพิ่มหรือหาย

## Plugin ของ Claude Code

ติดตั้งตาม[ขั้นตอนใน README](README.md#the-claude-code-plugin) มี 5 skill:

| คำสั่ง | ทำอะไร |
|---|---|
| `/pob2:build-guide` | ออกแบบบิลด์จากโจทย์ ให้คุณเลือก แล้วเขียนไกด์ endgame พร้อมตรวจข้อมูล เพิ่มช่วงเก็บเลเวลได้ |
| `/pob2:compile` | วัดตัวละครของคุณเทียบกับเป้า endgame แล้วออกแบบให้ดีขึ้นตามงบ เขียนเป็นไฟล์ใหม่ ไม่ทับไฟล์คุณ |
| `/pob2:pricing` | ของทั้งตัวต้องใช้เงินเท่าไรถ้าซื้อใหม่ อยู่ระดับไหน และซื้ออะไรดีตามงบ |
| `/pob2:writer` | เขียนไกด์จากบิลด์ที่ออกแบบเสร็จแล้ว |
| `/pob2:game-knowledge` | ตอบคำถามเรื่องกลไกเกม โดยมีแหล่งอ้างอิงทุกข้อ |

ยังไม่ได้ลองรันทั้ง 5 skill กับ 1.0 และช่วงเก็บเลเวลของไกด์ยังใช้ข้อมูลเควสต์ของ 0.5 (ดู[ข้อจำกัด](#อะไรใช้ได้กับ-10-แล้วบ้าง))

ส่วนประกอบอื่นใน plugin:

- **4 agent** ที่ build-guide เรียกใช้: coordinator, researcher, verifier และ writer
- **5 คำสั่ง** สำหรับจัดการ run: `pob2-check-run`, `pob2-run-log`, `pob2-render-audit`, `pob2-render-notes` และ `pob2-league-digest`
- **1 hook** ที่เตือนให้อ่านกฎซ้ำหลังบทสนทนาถูกย่อ

## ไฟล์และข้อมูลของคุณ

- **ไฟล์ PoB:** เขียนเมื่อสั่งเท่านั้น สำรองไฟล์เดิมก่อนทุกครั้ง และไม่เซฟทับถ้าไฟล์ถูกแก้จากที่อื่นหลังโหลด
- **tools ที่เขียนไฟล์บิลด์:** `lua_save_build`, `set_build_notes`, `restore_snapshot`, `import_build` (เมื่อใส่ `save_as`) และ `compile_plan`
- **tools ที่ต่ออินเทอร์เน็ต:** กลุ่มตลาดและราคา และ `import_build` เมื่อใส่ลิงก์ ที่เหลือทำงานในเครื่อง
- **คุกกี้ `POESESSID`:** อยู่ใน `.env` เท่านั้น ส่งเฉพาะตอนค้นตลาด และไม่ถูกเขียนลง log
- **เว็บลองของ:** ใช้สำเนาของบิลด์ รับการเชื่อมต่อจากเครื่องคุณเท่านั้น และ git ไม่เก็บ `web/data/` กับ `web/engine/`

## ค่าที่ตั้งได้

| ตัวแปร | ค่าเริ่มต้น | ใช้ทำอะไร |
|---|---|---|
| `POB_DIRECTORY` | `~/Documents/Path of Building (PoE2)/Builds` | โฟลเดอร์บิลด์ของ PoB |
| `POB_GUIDES_DIRECTORY` | `Guides` ข้างโฟลเดอร์บิลด์ | ที่เก็บงานทำไกด์ |
| `POESESSID` | ไม่มี | คุกกี้สำหรับ `find_upgrades` ใส่ใน `.env` เท่านั้น |
| `POE_LEAGUE` | ลีก softcore ปัจจุบัน | ลีกที่ใช้ค้นราคา |
| `POE_TRADE_DISABLED` | ไม่ตั้ง | `true` ซ่อน tools ที่ใช้เว็บเทรด |
| `POE_NINJA_DISABLED` | ไม่ตั้ง | `true` ปิด poe.ninja |
| `POB_TIMEOUT_MS` | `30000` | เวลารอการคำนวณ 1 ครั้ง (มิลลิวินาที) |
| `XDG_STATE_HOME` | `~/.local/state` | ที่เก็บไฟล์สำรอง สำเนา และชุด config |
| `PORT` (เว็บ) | `4318` | พอร์ตของเว็บลองของ |
| `POE_LOG` (เว็บ) | หาจาก Steam | ที่อยู่ของ `logs/Client.txt` |

ตัวแปรสำหรับนักพัฒนาอยู่ใน[ตารางเต็มของ README](README.md#configuration)

## อะไรใช้ได้กับ 1.0 แล้วบ้าง

ทดสอบ 26 ธ.ค. 2026 กับบิลด์ Monk เลเวล 94 บนผัง 1.0 ในโฟลเดอร์ชั่วคราว:

- **tools ใช้ได้ครบ 86 ตัว** เรียกแล้วได้คำตอบตามที่บอกไว้
- **`compile_plan` ให้ค่าตรงกับไฟล์ต้นฉบับ** เทียบ 36 ค่า รวม DPS, EHP และต้านทาน
- **ไม่ได้รันซ้ำในรอบนี้:** `search_trade_items` และการค้นจริงของ `find_upgrades` แต่ใช้ในลีกปัจจุบันมาแล้ว

การทดสอบนี้ดูว่า tool ทำงาน ไม่ได้เทียบตัวเลขทุกตัวกับโปรแกรม PoB บนหน้าจอ

**ยังไม่พร้อมสำหรับ 1.0:**

- **ช่วงเก็บเลเวลของ `/pob2:build-guide`:** ยังสั่งให้ใช้ตัวเลือกรางวัลเควสต์แบบเก่า ซึ่ง PoB 0.28 ย้ายไปไว้บนผังแล้ว
- **ข้อมูลลีก:** ยังไม่มีสรุปของ Conquerors of Wraeclast ใน `data/league/`
- **ชุดเทสต์ของ repo:** ผ่าน 4,247 จาก 4,744 ข้อ อีก 497 ข้อตกมาตั้งแต่ก่อนแก้รอบนี้ อย่างน้อย 199 ข้อตกเพราะแผนตัวอย่างใช้ตัวเลือกเควสต์ของ 0.5 ที่ PoB ลบไปแล้ว ที่เหลือยังไล่สาเหตุไม่ครบทุกข้อ

## ต่างจากต้นฉบับยังไง

repo นี้แก้ต่อจาก [parkerault/pob2-mcp](https://github.com/parkerault/pob2-mcp) (GPL-3.0) สิ่งที่เพิ่มหรือเปลี่ยน:

- อัปเครื่องคำนวณจาก PoB `0.23.1` เป็น `0.28.1` และใช้ผัง 1.0
- ปรับลิงก์เทรด ชุดอาวุธ ช่องใส่ของ และช่อง jewel ให้ตรงกับ PoB 0.28
- ปรับ `plan_leveling` เป็น 6 act
- `compile_plan`, `plan_from_build` และ `get_node_power` รองรับรางวัลเควสต์บนผัง 1.0 ซึ่งไม่ต้องต่อเส้นและไม่ใช้แต้ม
- `set_config`, `compile_plan` และ `plan_from_build` ใช้ custom modifier แบบใหม่ของ PoB 0.28 ได้
- แผนหลายช่วงเก็บสกิลที่มากับอาวุธไว้ครบ แม้แต่ละช่วงถืออาวุธคนละชิ้น
- เพิ่มเว็บลองของ โดยตัวจับเวลาแมพมาจาก [hetri-courses/pob2-mcp](https://github.com/hetri-courses/pob2-mcp) (MIT)
- แก้เทสต์ให้ยอมรับ Shadow และ Duelist ซึ่งเป็นคลาสของ PoE2 ตั้งแต่ 1.0
