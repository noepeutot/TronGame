export default class ViewLoader {
  static async load(path) {
    const res = await fetch(path);
    const html = await res.text();
    document.getElementById("app").innerHTML = html;
  }
}
