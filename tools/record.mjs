// Route only this game's own Web Audio graph to the walkthrough.
export async function attachAudio(page) {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;

    let mix, recorder;
    const blobs = [];
    function ensure(ctx) {
      if (mix) return;
      mix = ctx.createMediaStreamDestination();
      recorder = new MediaRecorder(mix.stream, {
        mimeType: "audio/webm;codecs=opus",
      });
      recorder.ondataavailable = (e) => blobs.push(e.data);
      window.captureAt = Date.now();
      recorder.start(1000);
    }
    AudioNode.prototype.connect = function (target, ...args) {
      if (target === this.context.destination) {
        ensure(this.context);
        connect.call(this, mix);
        return target;
      }
      return connect.call(this, target, ...args);
    };
    window.finishMix = () =>
      new Promise((resolve) => {
        recorder.onstop = () => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve({
              at: window.captureAt,
              data: reader.result.split(",")[1],
            });
          reader.readAsDataURL(new Blob(blobs));
        };
        recorder.stop();
      });
  });
}
