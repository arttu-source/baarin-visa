# Baarin Visa

Build a minimalist, flat-shaded low-poly 3D browser game using React Three Fiber (@react-three/fiber and @react-three/drei) set in a cozy, dimly lit Finnish pub (lähiöbaari). All visible UI, labels, and game content must be in natural Finnish.
3D Scene & Camera:
• Fixed first-person view seated at a wooden bar counter, looking across at a minimalist blocky low-poly bartender standing in front of wooden shelves lined with colorful low-poly bottles and warm pendant lamps.
• Use simple procedural geometry (boxGeometry, cylinderGeometry, sphereGeometry) with flatShading—no external 3D model files.
Gameplay Loop (7 Rounds):
1. Show a Finnish trivia prompt at the top (include 7 starter categories like "Nimeä suomalainen kunta", "Asia, joka löytyy kesämökiltä", "Suomalainen bändi tai artisti") with a 25-second countdown and a clean text input box at the bottom.
2. Match the player's answer (case-insensitive, with basic typo tolerance) against a built-in Finnish dictionary where each valid answer has a rarity score from 0 to 80.
3. The rarity score determines the ABV % of the drink served: 0% Vesi (wrong/common), 2.2% Kotikalja, 4.7% Keskiolut, 5.5% Lonkero, 12% Punaviini, 21% Minttuviina, 32% Salmari, 38% Koskenkorva, 60%–80% Pirtu.
4. Animate the bartender sliding a matching low-poly glass or bottle across the counter toward the camera, accompanied by a short, dry-humored Finnish bartender comment and a pop-up showing the answer's rarity % and drink ABV %.
5. Track total alcohol consumed across the 7 rounds, gradually adding a subtle, smooth camera sway as the total rises, and end with a printable-style Finnish bar receipt ("Kuitti") summarizing every round's answer, rarity, and drink.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://baarin-visa.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ffabed19-8c8d-5b41-929c-63a186d224ee).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
