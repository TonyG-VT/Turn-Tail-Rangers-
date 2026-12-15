// Silence only this automated page, keeping clocks, events and decoding intact.
export async function quiet(page) {
  await page.addInitScript(() => {
    const original = AudioNode.prototype.connect,
      sinks = new WeakMap();
    AudioNode.prototype.connect = function (destination, ...args) {
      if (destination === this.context.destination) {
        let muted = sinks.get(this.context);
        if (!muted) {
          muted = this.context.createGain();
          muted.gain.value = 0;
          original.call(muted, destination);
          sinks.set(this.context, muted);
        }
        original.call(this, muted, ...args);
        return destination;
      }
      return original.call(this, destination, ...args);
    };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.muted = true;
      return play.call(this);
    };
  });
}
