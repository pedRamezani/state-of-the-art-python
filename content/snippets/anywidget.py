"""Build a counter button that Python can read."""

import anywidget
import traitlets


class Counter(anywidget.AnyWidget):
    """A button that counts its clicks."""

    _esm = """
    export default {
      render({ model, el }) {
        const button = document.createElement("button");
        const show = () => {
          button.textContent = `Clicks: ${model.get("count")}`;
        };
        button.onclick = () => {
          model.set("count", model.get("count") + 1);
          model.save_changes();
        };
        model.on("change:count", show);
        show();
        el.append(button);
      },
    };
    """
    count = traitlets.Int(0).tag(sync=True)


# In a notebook, a cell that ends with `counter` shows the button.
counter = Counter(count=3)
print("Clicks:", counter.count)
