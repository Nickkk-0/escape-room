# Puzzle Guide: *The Midnight Will* (Single-Room Detective Case)

Complete spoiler walkthrough for the unified **36m × 28m Vance Manor Hall** (`manor-hall`) with 4 open areas.

---

## Case Verdict (Final Will Safe: `2314`)

| Case Pillar | Safe Digit | Answer | Where Proven |
| --- | --- | --- | --- |
| **WHO** (Killer) | `2` | **Dr. Julian Croft** | Empty `"J.C."` Vial inside Study Mantel Clock + Cayman Account `#8841` |
| **HOW** (Poison) | `3` | **Foxglove Extract (Digitalis)** | Kitchen Stove Brew Test (`Bottle #4` / `DIGI`) + Coroner's Report |
| **WHY** (Motive) | `1` | **Embezzlement (\$250,000)** | Reassembled Torn Letter + Study Strongbox (`8841`) |
| **WHERE** (Hiding Place) | `4` | **Study Mantel Clock** | Hidden drawer pops open at `11:20` |

### Suspect Alibis
1. **Lady Evelyn Vance (`1`)** — **Cleared** by the *Gardener's Log* in the **Greenhouse** (left at 10:30 PM).
2. **Dr. Julian Croft (`2`)** — **GUILTY** (Cayman Account `#8841`, medical glove smudges in Kitchen, `"J.C."` Foxglove vial in Mantel Clock).
3. **Marcus Thorne (`3`)** — **Cleared** on the **Detective Case Board** by the *Footman's Statement* (locked out on the rain-soaked Terrace during the storm).
4. **Clara Sterling (`4`)** — **Cleared** by the *Kitchen & Tea Log* in the **Kitchen** (left at 10:45 PM, before the 11:05 PM brew).

---

## Step-by-Step Interconnected Walkthrough

### 1. Area 1 (SW) — Detective Area
1. Inspect the **Crime Scene Tea Tray** (`(-9.0, 5.2)`) and log the **Coroner's Report**:
   > *"Clear, odorless poison, mimicked a heart attack."*
2. Pick up the **UV Flashlight** (`(-6.8, 5.4)`) with `[E]`. Press `[U]` anytime to toggle the UV beam ON/OFF, or `[G]` to drop it for a teammate.
3. Review the **Detective Case Board** (`(-14.6, 4.2)`) to see Marcus Thorne cleared by the Footman's Statement and track all 4 Case Pillars.

### 2. Area 2 (NW) — Greenhouse
1. Check **Vance's Experiment Clipboard** (`(-12.6, -8.4)`) for expected jar weights:
   - **Foxglove:** `150g`
   - **Hemlock:** `200g`
   - **Belladonna:** `110g`
2. Pick up each glowing plant jar (`[E]`) and press `[E]` at the **Brass Balance Scale** (`(-9.2, -7.2)`):
   - **Foxglove:** `150g − 146g = 4g` missing
   - **Hemlock:** `200g − 192g = 8g` missing
   - **Belladonna:** `110g − 105g = 5g` missing
3. Open the **Experiment Cabinet** panel at the scale and enter **`485`**:
   - **Twist Note:** Leaves clipped at 10:50 PM and carried toward the **Kitchen**.
   - **Gardener's Log:** Clears **Lady Evelyn** (left at 10:30 PM).
   - **Torn Letter Half #1:** *"I uncovered the missing \$250,000 from the Vance Foundation. Tomorrow morning I am turning the audit over to the police—"*

### 3. Area 3 (NE) — Kitchen
1. Walk to the **Scrubbed Kitchen Counter & Sink** (`(6.2, -11.4)`), switch the **UV Flashlight** ON (`[U]`), and press `[E]` to scan:
   - Reveals glowing botanical residue and medical glove smudges leading east to the **4 Unmarked Bottles**.
2. Pick up each of the 4 unmarked bottles on the East rack (`x = 15.2`) and press `[E]` at the **Kitchen Stove** (`(9.6, -7.8)`):
   - **Bottle #1 (Hemlock):** Cloudy white steam (`HEML`)
   - **Bottle #2 (Aconite):** Bright blue flame (`ACON`)
   - **Bottle #3 (Belladonna):** Amber-orange tint (`BELL`)
   - **Bottle #4 (Foxglove):** **Crystal clear & odorless** (`DIGI`) — matches the Coroner's Report!
3. Carry **Bottle #4** to the **Kitchen Pantry Lockbox** (`(11.8, -11.6)`) and press `[E]` to slot it (or open the panel and dial **`DIGI`**):
   - Proves **HOW = Foxglove (`3`)**.
   - **Kitchen & Tea Log:** Clears **Clara** (left 10:45 PM); kettle boiled at 11:05 PM, tea tray carried to the Study at **11:15 PM**.
   - **Study Matchbook & Ash:** Points to the **Study Fireplace**.

### 4. Area 4 (SE) — Study & Fireplace
1. Pick up the **Brass Fireplace Tongs** (`(15.0, 4.4)`) and press `[E]` at the **Stone Fireplace Embers** (`(15.4, 7.2)`) to rescue **Charred Letter Half #2**:
   > *"traced directly to Cayman Account #8841 — Dr. Julian Croft"*
2. Carry Letter Half #2 to the **Study Desk** (`(9.2, 6.8)`) and press `[E]` to lay it beside Letter Half #1.
3. Shine the **UV Flashlight** (`[U]` or the Desk panel button) to reveal hidden ink: *"Study Strongbox = Account #8841"*.
4. Enter **`8841`** on the **Study Strongbox**:
   - Proves **WHY = Embezzlement (`1`)**.
   - Reveals **Clockmaker's Tag:** *"My Mantel Clock runs 5 min FAST — hidden compartment opens at my nightly tea time."*
5. Combine **11:15 PM** (Kitchen & Tea Log) + **5 min FAST** = **`11:20`**. Open the **Fast Mantel Clock** (`(12.2, 11.4)`), set the hands to **`11:20`**, and click **Check Clock Time**.
6. Press `[E]` on the popped-open drawer (`study-vial-pickup`) to take the **Empty Foxglove Vial engraved `"J.C."`**:
   - Proves **WHO = Dr. Julian Croft (`2`)** and **WHERE = Study Mantel Clock (`4`)**.
   - Releases the brass security cover on the **Final Will Safe** in the Detective Area.

### 5. Area 1 (SW) — Final Will Safe Finale
1. Return to the **Final Will Safe** (`(-14.6, 9.2)`).
2. Dial **`2314`** (`2` Dr. Croft · `3` Foxglove · `1` Embezzlement · `4` Mantel Clock) and click **Spin Safe Wheel**.
3. Press `[E]` on the **Signed Will & Exit Key** inside the open safe (or click **Grab Signed Will & Close Case**) → **Victory!**
