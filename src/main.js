import "./styles.css";
import "./app.js";
if ("serviceWorker" in navigator && location.protocol === "https:" && !window.Capacitor) {
  addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
