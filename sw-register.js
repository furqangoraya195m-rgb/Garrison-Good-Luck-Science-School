if ("serviceWorker" in navigator &&
    location.protocol.startsWith("http")) {

  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register(
        "./sw.js",
        { updateViaCache: "none" }
      );

      // Check GitHub/hosting for a newer service worker.
      await registration.update();

      // Activate a waiting update immediately.
      if (registration.waiting) {
        registration.waiting.postMessage({
          type: "SKIP_WAITING"
        });
      }

      let reloaded = false;

      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (reloaded) return;
        reloaded = true;

        // Reload once when a new worker takes control.
        location.reload();
      });

    } catch (error) {
      console.warn("Service worker update failed:", error);
    }
  });
}
