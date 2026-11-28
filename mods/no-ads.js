// ==SunnyMod==
// @id           no-ads
// @name         No ads
// @version      1.0.0
// @apiVersion   1
// @description  Ads open, reward and close instantly so they can never softlock the game.
// ==/SunnyMod==

// Waits for the Playgama bridge to start, then makes every ad finish straight away.
let tries = 0;
const timer = setInterval(() => {
  const pb = window.bridge?.advertisement?._platformBridge;
  if (pb && pb._setInterstitialState && pb._setRewardedState) {
    clearInterval(timer);
    const IS = bridge.INTERSTITIAL_STATE, RS = bridge.REWARDED_STATE;
    const run = (setter, states) =>
      states.forEach((s, i) => setTimeout(() => setter.call(pb, s), i * 50));
    pb.showInterstitial = () =>
      run(pb._setInterstitialState, [IS.LOADING, IS.OPENED, IS.CLOSED]);
    pb.showRewarded = () =>
      run(pb._setRewardedState, [RS.LOADING, RS.OPENED, RS.REWARDED, RS.CLOSED]);
    api.log('ad patch applied');
  } else if (++tries > 120) {
    clearInterval(timer);
  }
}, 250);
