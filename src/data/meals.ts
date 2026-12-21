// Meals built from what I actually keep in the kitchen.
// Times are rough, for one person. "Basics" are things always on hand
// (oil, salt, spices, frozen veg, eggs, honey, sauce).

export const proteins = ["Chicken breast", "Ground beef", "Salmon", "Greek yogurt"] as const;
export const carbs = ["Oats", "Rice", "Pasta", "Potato", "Sweet potato", "Bread"] as const;

export type Protein = (typeof proteins)[number];
export type Carb = (typeof carbs)[number];
export type Moment = "after-run" | "before-run" | "any";

export interface Meal {
  name: string;
  protein: Protein;
  carb: Carb;
  minutes: number;
  moment: Moment;
  steps: string;
}

export const meals: Meal[] = [
  {
    name: "Yogurt oat bowl",
    protein: "Greek yogurt",
    carb: "Oats",
    minutes: 5,
    moment: "before-run",
    steps: "Greek yogurt over a bowl of oats, honey and whatever fruit is around. Light enough to eat a couple of hours before a run.",
  },
  {
    name: "Overnight oats",
    protein: "Greek yogurt",
    carb: "Oats",
    minutes: 5,
    moment: "before-run",
    steps: "Oats, Greek yogurt and milk in a jar the night before. Grab it on the way out the door.",
  },
  {
    name: "Chicken sandwich",
    protein: "Chicken breast",
    carb: "Bread",
    minutes: 15,
    moment: "any",
    steps: "Slice and pan-sear a chicken breast, then into bread with whatever sauce and greens you have.",
  },
  {
    name: "Beef rice bowl",
    protein: "Ground beef",
    carb: "Rice",
    minutes: 15,
    moment: "after-run",
    steps: "Brown the beef with garlic and soy sauce, throw frozen veg in at the end, serve over rice (microwave rice if you're short on time).",
  },
  {
    name: "Chicken and rice",
    protein: "Chicken breast",
    carb: "Rice",
    minutes: 25,
    moment: "after-run",
    steps: "Rice on while the chicken cooks in a pan with spices. The default post-run plate.",
  },
  {
    name: "Salmon rice bowl",
    protein: "Salmon",
    carb: "Rice",
    minutes: 20,
    moment: "after-run",
    steps: "Pan-fry or air-fry the salmon skin side down, serve over rice with soy sauce and veg.",
  },
  {
    name: "Beef pasta",
    protein: "Ground beef",
    carb: "Pasta",
    minutes: 25,
    moment: "after-run",
    steps: "Brown the beef, add a jar of tomato sauce, simmer while the pasta boils. Makes leftovers for tomorrow.",
  },
  {
    name: "Chicken pasta",
    protein: "Chicken breast",
    carb: "Pasta",
    minutes: 20,
    moment: "after-run",
    steps: "Diced chicken in the pan, toss with pasta, olive oil, garlic and parmesan or sauce.",
  },
  {
    name: "Beef and potato hash",
    protein: "Ground beef",
    carb: "Potato",
    minutes: 25,
    moment: "any",
    steps: "Dice potatoes small and crisp them in the pan, then add the beef and an egg on top if you want.",
  },
  {
    name: "Chicken and potato tray",
    protein: "Chicken breast",
    carb: "Potato",
    minutes: 35,
    moment: "any",
    steps: "Chicken and cubed potatoes on one tray with oil and spices, into the oven. Hands-off time.",
  },
  {
    name: "Salmon and sweet potato",
    protein: "Salmon",
    carb: "Sweet potato",
    minutes: 30,
    moment: "after-run",
    steps: "Sweet potato cubes in the oven first, salmon goes on the same tray for the last 12 minutes or so.",
  },
  {
    name: "Beef and sweet potato bowl",
    protein: "Ground beef",
    carb: "Sweet potato",
    minutes: 25,
    moment: "any",
    steps: "Microwave the sweet potato, brown the beef with spices, load it into the potato.",
  },
  {
    name: "Salmon toast",
    protein: "Salmon",
    carb: "Bread",
    minutes: 15,
    moment: "any",
    steps: "Flake leftover or quickly pan-fried salmon onto toast with Greek yogurt or cream cheese and lemon.",
  },
];
