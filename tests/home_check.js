// Where "here" is. The header names a city and prints the machine's time
// beside it, so the two have to be the same place. The zone's own city is
// the default — America/Chicago reads "Chicago" — and a tracked city on that
// same zone can take the name instead. Run: node tests/home_check.js
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "Model.js"), "utf8")
  .replace(".pragma library", "");
const box = {};
new Function(src + `; this.M={
  labelForZoneId, sharesHomeZone, homeCityFor, rowIsHome, homeCityAfterChoice
};`).call(box);
const M = box.M;

let n = 0, f = 0;
const t = (k, a, b) => {
  n++;
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    f++;
    console.log("  FAIL", k, JSON.stringify(a), "!=", JSON.stringify(b));
  }
};

const CHI = "America/Chicago";
const LON = "Europe/London";

t("the zone's own city is its last segment", M.labelForZoneId(CHI), "Chicago");

// --- who may be here -------------------------------------------------------
t("a city on the machine's zone may be here", M.sharesHomeZone(CHI, CHI), true);
t("a city on another zone may not", M.sharesHomeZone(LON, CHI), false);
t("an empty zone may not", M.sharesHomeZone("", CHI), false);
t("with no local zone, nobody may", M.sharesHomeZone(CHI, ""), false);

// Nashville stores its name. Chicago stores nothing: blank already means
// Chicago, and a stored "Chicago" would be a second way to say the default.
t("Nashville is stored by name", M.homeCityFor("Nashville", CHI, CHI), "Nashville");
t("the zone's own city stores a blank", M.homeCityFor("Chicago", CHI, CHI), "");
t("a padded name is the same city", M.homeCityFor("  Nashville  ", CHI, CHI), "Nashville");
t("London cannot be here on a Chicago clock", M.homeCityFor("London", LON, CHI), null);
t("a blank label is not a city", M.homeCityFor("  ", CHI, CHI), null);
t("no local zone, no home", M.homeCityFor("Nashville", CHI, ""), null);

// --- which row the header is already naming --------------------------------
t("blank home is the zone's city", M.rowIsHome("Chicago", CHI, "", CHI), true);
t("a same-zone alias is not home until chosen", M.rowIsHome("Nashville", CHI, "", CHI), false);
t("the chosen alias is home", M.rowIsHome("Nashville", CHI, "Nashville", CHI), true);
t("the zone's city steps aside once an alias is chosen",
  M.rowIsHome("Chicago", CHI, "Nashville", CHI), false);
t("another zone is never home, even named as such",
  M.rowIsHome("London", LON, "London", CHI), false);

// --- the click -------------------------------------------------------------
// Not home yet: the click names it.
t("choosing Nashville names Nashville",
  M.homeCityAfterChoice("Nashville", CHI, "", CHI), "Nashville");
// Already home: the click must not undo it. A second press is how someone
// retries a control that looked dead, and reversing the city would punish that.
t("choosing the current override leaves it",
  M.homeCityAfterChoice("Nashville", CHI, "Nashville", CHI), null);
t("choosing the default home changes nothing",
  M.homeCityAfterChoice("Chicago", CHI, "", CHI), null);
// Chicago, while Nashville is home, is the way back. It stores a blank.
t("choosing the zone's city releases the override",
  M.homeCityAfterChoice("Chicago", CHI, "Nashville", CHI), "");
t("London is not a choice",
  M.homeCityAfterChoice("London", LON, "", CHI), null);
t("an empty label is not a choice",
  M.homeCityAfterChoice("", CHI, "", CHI), null);

console.log(`  -> ${n - f}/${n} home assertions passed`);
process.exit(f ? 1 : 0);
