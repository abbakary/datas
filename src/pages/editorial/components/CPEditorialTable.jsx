import { useMemo, useRef, useState, useCallback } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  flexRender,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { statusMeta, scoreColor } from "../../../utils/editorialWorkspaceData";

const ROW_HEIGHT = 52;

export default function CPEditorialTable({
  data,
  cp,
  selectedId,
  onSelect,
  statusFilter,
  typeFilter,
  search,
}) {
  const [columnSizing, setColumnSizing] = useState({});
  const [columnPinning] = useState({ left: ["status"], right: [] });
  const [sorting, setSorting] = useState([]);

  const filteredData = useMemo(() => {
    return data.filter((row) => {
      if (statusFilter && statusFilter !== "all" && row.status !== statusFilter) return false;
      if (typeFilter && typeFilter !== "all" && row.type !== typeFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          row.title?.toLowerCase().includes(q) ||
          row.submittedBy?.toLowerCase().includes(q) ||
          row.type?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data, statusFilter, typeFilter, search]);

  const columns = useMemo(
    () => [
      {
        id: "status",
        accessorKey: "status",
        header: "Status",
        size: 110,
        cell: ({ getValue }) => {
          const meta = statusMeta(getValue(), cp);
          return (
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: 20,
                background: meta.bg,
                color: meta.color,
                textTransform: "uppercase",
                display: "inline-block",
              }}
            >
              {meta.label}
            </span>
          );
        },
      },
      {
        id: "type",
        accessorKey: "type",
        header: "Type",
        size: 90,
        cell: ({ getValue }) => (
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              padding: "3px 9px",
              borderRadius: 20,
              background: cp.accentDim,
              color: cp.accent,
            }}
          >
            {getValue()}
          </span>
        ),
      },
      {
        id: "title",
        accessorKey: "title",
        header: "Title",
        size: 220,
        cell: ({ getValue }) => (
          <span style={{ fontWeight: 600, color: cp.text, fontSize: 12 }}>{getValue()}</span>
        ),
      },
      {
        id: "submittedBy",
        accessorKey: "submittedBy",
        header: "Submitted By",
        size: 120,
      },
      {
        id: "aiScore",
        accessorKey: "aiScore",
        header: "AI Score",
        size: 80,
        cell: ({ getValue }) => {
          const v = getValue();
          const color = scoreColor(v, cp);
          return (
            <span style={{ fontWeight: 800, color, fontSize: 12 }}>{v}%</span>
          );
        },
      },
      {
        id: "lastUpdated",
        accessorKey: "lastUpdated",
        header: "Last Updated",
        size: 100,
        cell: ({ getValue }) => {
          const d = getValue();
          return d ? new Date(d).toLocaleDateString() : "—";
        },
      },
    ],
    [cp]
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { columnSizing, columnPinning, sorting },
    onColumnSizingChange: setColumnSizing,
    onSortingChange: setSorting,
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    enableColumnPinning: true,
  });

  const parentRef = useRef(null);
  const rows = table.getRowModel().rows;

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
  });

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalHeight = rowVirtualizer.getTotalSize();

  const getPinStyle = useCallback(
    (column) => {
      const pinned = column.getIsPinned();
      if (!pinned) return {};
      return {
        position: "sticky",
        left: pinned === "left" ? `${column.getStart("left")}px` : undefined,
        right: pinned === "right" ? `${column.getAfter("right")}px` : undefined,
        zIndex: 3,
        background: cp.card,
      };
    },
    [cp.card]
  );

  return (
    <div className="editorial-table-wrap" style={{ borderColor: cp.cardBorder }}>
      <div
        ref={parentRef}
        className="editorial-scroll"
        style={{ maxHeight: 420, overflow: "auto" }}
      >
        <table className="editorial-table" style={{ width: "100%" }}>
          <thead style={{ background: cp.bgElevated }}>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} style={{ borderBottom: `1px solid ${cp.cardBorder}` }}>
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    style={{
                      width: header.getSize(),
                      color: cp.textMuted,
                      background: cp.bgElevated,
                      position: "relative",
                      ...getPinStyle(header.column),
                    }}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    {header.column.getCanResize() && (
                      <div
                        onMouseDown={header.getResizeHandler()}
                        onTouchStart={header.getResizeHandler()}
                        className={`col-resizer${header.column.getIsResizing() ? " is-resizing" : ""}`}
                      />
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody style={{ height: totalHeight, position: "relative" }}>
            {virtualRows.map((vRow) => {
              const row = rows[vRow.index];
              const isSelected = row.original.id === selectedId;
              return (
                <tr
                  key={row.id}
                  onClick={() => onSelect(row.original)}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${vRow.size}px`,
                    transform: `translateY(${vRow.start}px)`,
                    borderBottom: `1px solid ${cp.cardBorder}`,
                    background: isSelected ? cp.accentDim : "transparent",
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.background = cp.rowHover;
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.currentTarget.style.background = "transparent";
                  }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      style={{
                        width: cell.column.getSize(),
                        color: cp.textSecondary,
                        ...getPinStyle(cell.column),
                      }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div style={{ padding: 40, textAlign: "center", color: cp.textMuted, fontSize: 13 }}>
            No items match your filters.
          </div>
        )}
      </div>
      <div
        style={{
          padding: "10px 14px",
          borderTop: `1px solid ${cp.cardBorder}`,
          fontSize: 11,
          color: cp.textMuted,
          background: cp.bgElevated,
        }}
      >
        {rows.length} item{rows.length !== 1 ? "s" : ""} · columns resize · pinned status
      </div>
    </div>
  );
}
