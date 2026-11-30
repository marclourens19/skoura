"use strict";

// Small fixed-row windowing primitive shared by histories and vocabulary grids.
// Only visible rows plus a small overscan are present in the DOM. The complete
// collection remains represented by the canvas height, so native scrolling,
// keyboard focus and the app's styled scrollbar keep their normal behaviour.
(function exposeVirtualCollection(root) {
  class VirtualCollection {
    constructor({
      container,
      scrollElement = container,
      renderItem,
      itemHeight,
      gap = 0,
      minColumnWidth = 0,
      overscanRows = 3,
      onNearEnd = null
    }) {
      if (!container || !scrollElement || typeof renderItem !== "function") {
        throw new TypeError("VirtualCollection requires a container, scroller, and item renderer.");
      }
      this.container = container;
      this.scrollElement = scrollElement;
      this.renderItem = renderItem;
      this.itemHeight = Math.max(1, Number(itemHeight) || 1);
      this.gap = Math.max(0, Number(gap) || 0);
      this.minColumnWidth = Math.max(0, Number(minColumnWidth) || 0);
      this.overscanRows = Math.max(0, Math.floor(Number(overscanRows) || 0));
      this.onNearEnd = typeof onNearEnd === "function" ? onNearEnd : null;
      this.items = [];
      this.renderedRange = "";
      this.nearEndRequestedForLength = -1;
      this.destroyed = false;

      this.canvas = document.createElement("div");
      this.canvas.className = "virtual-collection-canvas";
      this.container.classList.add("is-virtualised");
      if (this.scrollElement === this.container) this.container.classList.add("virtual-scroll-viewport");
      this.container.replaceChildren(this.canvas);

      this.onScroll = () => this.renderWindow();
      this.scrollElement.addEventListener("scroll", this.onScroll, { passive: true });
      this.resizeObserver = typeof ResizeObserver === "function"
        ? new ResizeObserver(() => this.refresh())
        : null;
      this.resizeObserver?.observe(this.container);
      if (this.scrollElement !== this.container) this.resizeObserver?.observe(this.scrollElement);
    }

    columnCount() {
      if (!this.minColumnWidth) return 1;
      const width = Math.max(1, this.container.clientWidth);
      return Math.max(1, Math.floor((width + this.gap) / (this.minColumnWidth + this.gap)));
    }

    containerOffset() {
      if (this.scrollElement === this.container) return 0;
      const containerRect = this.container.getBoundingClientRect();
      const scrollRect = this.scrollElement.getBoundingClientRect();
      return containerRect.top - scrollRect.top + this.scrollElement.scrollTop;
    }

    setItems(items, { resetScroll = false } = {}) {
      this.items = Array.isArray(items) ? items : [];
      this.renderedRange = "";
      if (this.nearEndRequestedForLength !== this.items.length) this.nearEndRequestedForLength = -1;
      if (resetScroll) {
        if (this.scrollElement === this.container) this.scrollElement.scrollTop = 0;
        else {
          const top = this.containerOffset();
          if (this.scrollElement.scrollTop > top) this.scrollElement.scrollTop = Math.max(0, top);
        }
      }
      this.refresh();
    }

    refresh() {
      if (this.destroyed) return;
      this.renderedRange = "";
      this.renderWindow();
    }

    renderWindow() {
      if (this.destroyed) return;
      const columns = this.columnCount();
      const rows = Math.ceil(this.items.length / columns);
      const rowStride = this.itemHeight + this.gap;
      const totalHeight = rows ? (rows * rowStride) - this.gap : 0;
      this.canvas.style.height = `${totalHeight}px`;
      if (this.scrollElement !== this.container) this.container.style.height = `${totalHeight}px`;

      const viewportStart = Math.max(0, this.scrollElement.scrollTop - this.containerOffset());
      const viewportEnd = viewportStart + this.scrollElement.clientHeight;
      const firstRow = Math.max(0, Math.floor(viewportStart / rowStride) - this.overscanRows);
      const lastRow = Math.min(rows, Math.ceil(viewportEnd / rowStride) + this.overscanRows);
      const rangeKey = `${firstRow}:${lastRow}:${columns}:${this.items.length}:${this.container.clientWidth}`;
      if (rangeKey === this.renderedRange) return;
      this.renderedRange = rangeKey;

      const width = this.container.clientWidth;
      const itemWidth = columns === 1 ? width : (width - ((columns - 1) * this.gap)) / columns;
      const nodes = [];
      for (let row = firstRow; row < lastRow; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const index = (row * columns) + column;
          if (index >= this.items.length) break;
          const node = this.renderItem(this.items[index], index);
          if (!(node instanceof Element)) continue;
          node.classList.add("virtual-collection-item");
          node.style.position = "absolute";
          node.style.top = `${row * rowStride}px`;
          node.style.left = `${column * (itemWidth + this.gap)}px`;
          node.style.width = `${itemWidth}px`;
          node.style.height = `${this.itemHeight}px`;
          nodes.push(node);
        }
      }
      this.canvas.replaceChildren(...nodes);
      if (
        this.onNearEnd
        && this.items.length
        && lastRow >= Math.max(0, rows - this.overscanRows)
        && this.nearEndRequestedForLength !== this.items.length
      ) {
        const requestedLength = this.items.length;
        this.nearEndRequestedForLength = requestedLength;
        Promise.resolve()
          .then(() => this.onNearEnd(requestedLength))
          .finally(() => {
            if (this.items.length === requestedLength) this.nearEndRequestedForLength = -1;
          });
      }
    }

    destroy({ clear = false } = {}) {
      if (this.destroyed) return;
      this.destroyed = true;
      this.scrollElement.removeEventListener("scroll", this.onScroll);
      this.resizeObserver?.disconnect();
      this.container.classList.remove("is-virtualised");
      this.container.classList.remove("virtual-scroll-viewport");
      this.container.style.removeProperty("height");
      if (clear) this.container.replaceChildren();
    }
  }

  root.VirtualCollection = Object.freeze({ VirtualCollection });
})(typeof window !== "undefined" ? window : globalThis);
