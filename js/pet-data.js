/* Meowtiply — kitten shop catalogue, levels and care rules */
(function () {
  'use strict';

  /* kind: food (used up) | medicine (used up) | toy (kept) | furniture (kept, shown in the room)
     health / happy: how much the meter rises · love: affection gained */
  const ITEMS = [
    { id: 'fish', cat: 'food', name: 'Dried fish', price: 1, icon: 'item-1-dried-fish', health: 3, happy: 8, love: 2 },
    { id: 'biscuit', cat: 'food', name: 'Cat biscuit', price: 1, icon: 'item-2-biscuit', health: 5, happy: 5, love: 2 },
    { id: 'milk', cat: 'food', name: 'Kitten milk', price: 2, icon: 'item-10-milk-carton', health: 12, happy: 6, love: 3 },
    { id: 'can', cat: 'food', name: 'Tuna can', price: 2, icon: 'item-3-cat-can', health: 10, happy: 10, love: 4 },
    { id: 'salmon', cat: 'food', name: 'Fresh fish', price: 3, icon: 'item-4-fresh-fish', health: 12, happy: 18, love: 6 },

    { id: 'vitamins', cat: 'medicine', name: 'Vitamin drops', price: 2, icon: 'pet-vitamins', health: 20, happy: 0, love: 2 },
    { id: 'medicine', cat: 'medicine', name: 'Sniffle medicine', price: 3, icon: 'pet-medicine', health: 45, happy: 5, love: 4 },

    { id: 'yarn', cat: 'toy', name: 'Yarn ball', price: 4, icon: 'item-5-yarn-ball', health: 0, happy: 12, love: 3 },
    { id: 'brush', cat: 'toy', name: 'Soft brush', price: 5, icon: 'pet-brush', health: 10, happy: 6, love: 3 },
    { id: 'wand', cat: 'toy', name: 'Feather wand', price: 6, icon: 'item-7-feather-wand', health: 2, happy: 18, love: 4 },
    { id: 'mouse', cat: 'toy', name: 'Catnip mouse', price: 8, icon: 'item-9-catnip-mouse', health: 0, happy: 25, love: 5 },

    { id: 'rug', cat: 'furniture', name: 'Fish rug', price: 6, icon: 'pet-rug', love: 8 },
    { id: 'bed', cat: 'furniture', name: 'Cosy bed', price: 8, icon: 'item-6-cat-bed', love: 10 },
    { id: 'post', cat: 'furniture', name: 'Scratching post', price: 10, icon: 'pet-scratch-post', love: 12 },
    { id: 'window', cat: 'furniture', name: 'Sunny window', price: 12, icon: 'pet-window', love: 15 },
    { id: 'tree', cat: 'furniture', name: 'Cat tree', price: 18, icon: 'pet-cat-tree', love: 20 }
  ];

  const CATEGORIES = [
    ['food', 'Treats'], ['toy', 'Toys'], ['furniture', 'Furniture'], ['medicine', 'Medicine']
  ];

  /* Total affection needed to reach each level (index 0 = level 1) */
  const LEVELS = [0, 20, 50, 90, 140, 200, 270, 350, 440, 540];
  const TITLES = ['Tiny Kitten', 'Curious Kitten', 'Playful Kitten', 'Cuddly Kitten', 'Clever Kitten',
    'Brave Kitten', 'Flower Kitten', 'Super Kitten', 'Star Kitten', 'Royal Kitten'];
  const REWARDS = { 3: 'a mint collar with a bell', 5: 'a red bow', 7: 'a flower', 10: 'a golden crown' };

  const RULES = {
    levelNeeds: 60,        // health AND happiness must be at least this to level up
    sickBelow: 40,         // below this health the kitten has the sniffles
    healthPerDay: 8,       // meters drift down slowly while away …
    happyPerDay: 12,
    floor: 25,             // … but never below this: the kitten is never badly hurt and never leaves
    furnitureSlow: 0.08,   // each piece of furniture slows the drift by 8%
    treatsPerDay: 5,
    cuddlesPerDay: 8,
    playsPerToy: 3,        // plays per toy per day that earn affection
    visitLove: 3,
    welcome: { fish: 3 }
  };

  window.MPetData = { ITEMS, CATEGORIES, LEVELS, TITLES, REWARDS, RULES };
})();
