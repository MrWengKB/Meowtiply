# Game Design Document (GDD): Meowtiply

**Repository:** `MrWengKB/Meowtiply`  
**Target Audience:** Primary school students in Singapore (ages 7–9, P2–P3)  
**Platform:** Responsive Web Application (Desktop, Tablet, Mobile)  
**Theme:** Playful, cute cat theme  
**UI Language:** English (with bilingual English/Chinese multiplication chants)  
**Architecture:** Lightweight vanilla web stack (`index.html`, `style.css`, `script.js`) hosted on GitHub Pages

---

## 1. Concept & Vision

**Meowtiply** is a cheerful, cat-themed web app designed to help young learners master the multiplication tables (1× to 10×). While Singapore primary schools teach multiplication using English chants (e.g., *"Three fours are twelve"*), many students find the rhythmic brevity of traditional Chinese multiplication chants (e.g., *"三四十二"*) easier to memorize.

This app bridges both worlds: an **English-first interface** paired with **bilingual visual and audio chants**, concrete cat-themed visual arrays, and a gentle progression from guided discovery to independent assessment.

---

## 2. Visual & Audio Direction

* **Art Style:** Flat vector, rounded corners, pastel and warm color palette (cream background, soft peach, mint green, sky blue, butter yellow, coral accents).
* **Typography:** Large, rounded, high-legibility sans-serif fonts (e.g., *Fredoka* or *Nunito*) for numbers and English text; clean rounded CJK font (e.g., *Noto Sans SC*) for Chinese chants.
* **Cat-Themed Array Sprites (Inline SVGs):** Each multiplication table (1× to 10×) features distinct, adorable, neatly aligned items in rows and columns:
  * Dried fish (*ikan bilis* / 小鱼干)
  * Cat biscuits / kibble
  * Cat food cans
  * Fresh fish
  * Yarn balls
  * Round cat beds
  * Feather wands
  * Paw prints / Catnip mice / Milk cartons
* **Feedback & Audio:**
  * Soft, playful SFX (gentle *meow* on lesson complete, cheerful chime on correct answer, soft *boing* on retry).
  * Optional toggleable Voiceover (Web Speech API) for both English and Chinese chants.
  * Friendly cat mascot that reacts to progress (purring, jumping, holding a magnifying glass for tips, waving a paw).

---

## 3. Core Architecture & Navigation

A clean, persistent top or bottom navigation bar with three main modes and large, friendly icons:

1. **Learn** (Book / Paw icon)
2. **Practice** (Pencil / Yarn icon)
3. **Test Myself** (Trophy / Fish icon)

**Settings Drawer (Top Corner):**
* Sound SFX: On / Off
* Chinese Chant Visibility: On / Off (default: **ON**)
* Pinyin Display: On / Off (default: **OFF**)
* Audio Voice Language: English / Chinese / Both

---

## 4. Mode Breakdown

### 4.1 Learn Mode (10 Lessons: 1× to 10×)
* **Lesson Selection:** 10 rounded cat-paw cards labeled **1×** through **10×** with progress checkmarks stored in `localStorage`.
* **Equation Deck:** Each lesson displays facts from `×1` to `×10`.
  * **Equation:** e.g., `3 × 4 = 12` (Large font)
  * **English Chant:** *"Three fours are twelve"*
  * **Chinese Chant:** *"三四十二"* (Pinyin toggleable: *sān sì shí èr*). Because the traditional Chinese *九九乘法表* ends at `9×9`, `10×` facts display the English chant (*"Ten fours are forty"*) alongside a helpful bilingual note (e.g., *"四乘十得四十 / 4 + 0"*).
  * **Interactive Array Visual:** Neatly arranged grid of cat items matching the equation (e.g., 3 rows of 4 dried fish). Tapping or hovering highlights rows one by one and skip-counts up (`4`, `8`, `12`).
* **Commutative Property Visualizer (Turn-Around Facts):**
  * When a student reaches a fact already seen in an earlier lesson (e.g., `3 × 2` after completing `2×`), show a cute **"Flip It!"** badge/button.
  * Tapping **"Flip It!"** triggers a smooth 90° rotation animation of the item grid, visually proving that `3 rows of 2` equals `2 rows of 3` (`3 × 2 = 2 × 3`).
* **Pattern Discovery Callouts ("Cat's Secret Tip!"):**
  * Interactive, bite-sized highlight boxes at the end of key lessons to guide students in spotting patterns themselves:
    * **1×:** Any number times 1 stays itself.
    * **2×:** Always even numbers (skip-counting by 2s).
    * **5×:** Answers end in **5** or **0**.
    * **9×:** Tens digit is `(multiplier - 1)`, and the tens + ones digits add up to **9** (e.g., `9 × 4 = 36` → `3` is `4 - 1`, and `3 + 6 = 9`). Includes a mini interactive digit-sum checker.
    * **10×:** Answers end in **0** (just add a zero!).

### 4.2 Practice Mode (Guided & Forgiving)
* **Setup Screen:**
  * **Quick Match:** Select a single lesson from Learn (1× to 10×).
  * **Custom Mix:** Multi-select checkboxes for any combination of tables (1× to 10×).
  * **Question Type Toggle:**
    * *Standard:* Find the product (`3 × 4 = [ ? ]`)
    * *Missing Factor (Pre-Division):* Given the product and one factor, find the other (`3 × [ ? ] = 12` or `[ ? ] × 4 = 12`)
    * *Mixed:* Both types
  * **Session Length:** 5, 10, 15 questions, or Endless.
* **Gameplay UI:**
  * **One question per screen** in extra-large font.
  * **Input:** On-screen chunky cat-themed number pad (`0–9`, Backspace, Check) plus physical keyboard support.
* **Feedback Loop:**
  * **Correct Answer:** Confetti/paw-print burst, encouraging phrase (*"Purr-fect!"*, *"Meow-velous!"*), brief bilingual chant reinforcement, then advances to the next question.
  * **Wrong Answer:** Gentle encouraging message (*"Almost! Let's count together."*). **Does not reveal the answer immediately.** Instead, it renders the **cat-item array visual** for the question so the student can visually count and **retry** until correct.

### 4.3 Test Myself Mode (Assessment)
* **Setup Screen:** Choose tables to include (specific table, range like 1–5, or All 1–10), question type (Standard / Missing Factor / Mixed), and number of questions (10 or 20).
* **Gameplay UI:**
  * Same clean, single-question, large-font layout as Practice.
  * **Strict Rules:** No hints, no visual arrays during the test, no retries. Submitting an answer immediately advances to the next question.
* **Results & Review Screen:**
  * **Score Summary:** Large score display (e.g., `8 / 10`), star/fish rating, and celebratory cat reaction.
  * **Mistake Review List:** Shows only the questions answered incorrectly, displaying:
    * The user's wrong answer vs. the correct answer
    * The bilingual chants (English & Chinese)
    * A preview button to open the visual array so the student can learn from the mistake
  * **Actions:** *"Retry Mistakes"*, *"Try Another Test"*, or *"Back to Learn"*.

### 4.4 My Kitten (Pet System)
* **Adopt:** Choose a coat and a name. One kitten per device.
* **Care:** Cuddles, treats, toys, furniture and medicine raise **affection**, **health** and **happiness**.
* **Shop:** Everything is bought with stars earned in Learn, Practice and Test Myself.
* **Outfits:** Hats, neckwear, glasses, a sweater and a cape, tried on before buying and changed in the Wardrobe.
* **Levels 1 to 10:** Need enough affection, plus health and happiness of 60 or more. Accessories unlock at levels 3, 5, 7 and 10.
* **Gentle by design:** Meters drift down slowly with a safe floor. The kitten can get the sniffles, but never dies, leaves or loses levels.

---

## 5. Project Structure

```text
Meowtiply/
├── index.html       # Main single-page layout (Learn / Practice / Test Myself views)
├── style.css        # Pastel theme, rounded typography, responsive grid, flip animations
├── script.js        # App state, quiz/test logic, array renderer, audio/TTS, localStorage
├── data.js          # 1x–10x multiplication facts, bilingual chants, Pinyin, pattern tips
├── assets/          # Custom mascot illustrations, app icon, and optional sprites/SFX
└── GDD.md           # This design document
```

---

## 6. Data Structure (`data.js`)

```json
{
  "factorA": 3,
  "factorB": 4,
  "product": 12,
  "enChant": "Three fours are twelve",
  "zhChant": "三四十二",
  "zhPinyin": "sān sì shí èr",
  "isTraditionalNineByNine": true,
  "itemType": "dried_fish",
  "isCommutativeRepeat": true,
  "pairReference": "4x3"
}
```

*Note: For `10×` facts, set `"isTraditionalNineByNine": false` and provide an extension note so parents and students understand why it differs from the classic `9×9` chant.*

---

## 7. Technical Stack & Hosting

* **Frontend:** Vanilla HTML5, CSS3, and JavaScript (no build step required, easy to maintain and extend).
* **Storage:** `localStorage` to save completed lessons, star counts, and user preferences (zero backend, privacy-friendly for young learners).
* **Assets:** Inline SVGs for crisp scaling of cat items across retina screens and tablets; Web Speech API for lightweight bilingual TTS.
* **Hosting:** GitHub Pages directly from the `MrWengKB/Meowtiply` repository.

---

## 8. Development Milestones

* **Phase 1 — Core UI & Learn Mode:** Navigation bar, 1×–10× lesson selector, SVG cat-item array generator, bilingual chant cards, row-highlight skip-counting, and the 90° commutative flip animation.
* **Phase 2 — Pattern Tips & Practice Mode:** Interactive *"Cat's Secret Tip"* callouts (1×, 2×, 5×, 9×, 10×), Practice setup, big-font single-question view, on-screen numpad, missing-factor generator, and retry-with-array logic.
* **Phase 3 — Test Mode & Polish:** Test Myself flow, results/review screen with mistake breakdown, SFX/TTS audio integration, and `localStorage` progress badges.
