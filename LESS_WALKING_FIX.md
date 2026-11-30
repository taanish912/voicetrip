# Less-walking recommendation fix

When a user says “I don't want too much walking”, VoiceTrip now keeps all routes that meet the hard constraints (such as the user's budget) and ranks them from least to most walking. It no longer filters only routes with strictly fewer walking minutes than whichever card happened to be selected before the utterance.

The first ranked option is also selected as the active journey, so the Map screen reflects the new recommendation instead of retaining a previously selected route.

For the current illustrative Koramangala → Kempegowda Airport dataset, with a ₹700 budget, the expected order is:

1. Rapido Bike — 1 min walking
2. Uber Cab — 2 min walking
3. Auto + Metro — 6 min walking
4. BMTC Bus — 17 min walking

These are prototype estimates, not live route or provider data.
