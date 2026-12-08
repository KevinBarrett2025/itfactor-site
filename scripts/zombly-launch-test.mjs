import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../assets/js/zombly-launch.js", import.meta.url), "utf8");
const cases = [
  ["coming-soon", "https://itfactor.studio/zombly/safety-and-compatibility", "zombly_compatibility_click"],
  ["available", "https://apps.apple.com/us/app/id6805069958", "app_store_click"],
  ["available", "https://apps.apple.com/app/apple-store/id6805069958?pt=127862962&ct=zombly_web_launch&mt=8", "app_store_click"],
  ["available", "https://apps.apple.com/us/app/id6756082184", null],
  ["available", "https://apps.apple.com/us/app/id6805069958?email=fixture", null],
  ["available", "https://apps.apple.com/app/apple-store/id6805069958?pt=127862962&ct=zombly_web_launch&mt=8&email=fixture", null],
  ["available", "https://apps.apple.com/app/apple-store/id6805069958?ct=take23", null],
  ["coming-soon", "https://itfactor.studio/zombly/support", null],
  ["coming-soon", "https://itfactor.studio/zombly/safety-and-compatibility?email=fixture", null],
  ["coming-soon", "https://apps.apple.com/us/app/id6805069958", null],
  ["unrelated", "https://apps.apple.com/us/app/id6756082184", null],
];
for (const [state, href, event] of cases) {
  class Anchor {
    addEventListener(name, callback) {
      assert.equal(name, "click");
      assert.equal(this.click, undefined);
      this.click = callback;
    }
  }
  const link = new Anchor();
  link.href = href;
  const dataLayer = [];
  vm.runInNewContext(source, {
    document: { querySelector: () => state === "unrelated" ? null : {
      dataset: { zomblyAvailability: state },
      querySelector: () => link,
    } },
    location: new URL("https://itfactor.studio/zombly"),
    window: { dataLayer },
    HTMLAnchorElement: Anchor,
    URL,
  });
  assert.equal(dataLayer.length, 0);
  link.click?.();
  assert.equal(dataLayer.length, event ? 1 : 0, state + " " + href);
  if (event) {
    const message = dataLayer[0];
    assert.equal(message.event, event);
    assert.equal(message.product, "zombly");
    assert.equal(message.page_state, state);
    assert.equal(message.campaign_id, new URL(href).searchParams.get("ct"));
    assert.equal(message.destination_url, href);
    assert.deepEqual(Object.keys(message).sort(),
      ["campaign_id", "cta_location", "destination_url", "event", "page_state", "page_type", "product"]);
    link.click();
    assert.equal(dataLayer.length, 2, "One event per separate activation");
  }
  console.log("PASS", state, href.replace("email=fixture", "[test query]"), event ?? "no event");
}
