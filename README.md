# MealCraft

**Work in progress**

MealCraft is a virtual kitchen for experimenting with ingredients, cooking methods, taste predictions, and nutrition estimates. It includes a mixing bowl animation and community rooms for recipes, meal recommendations, and chat.

## Run locally

Install Node.js 20 or later. From the project directory, run:

```sh
node server.js
```

Keep the server running and open http://127.0.0.1:3000 in your desktop browser. The server stores community posts in a local JSON file. No downloads or additional dependencies are required.

You can also open index.html directly to use the kitchen and preview the community in the same browser. For a shared community accessible across devices, deploy the Node server to a host with persistent storage. Set HOST=0.0.0.0, PORT to the host's assigned port, and MEALCRAFT_DATA to a persistent file location. The current community uses user-chosen display names, and account authentication and moderation are still in development.
