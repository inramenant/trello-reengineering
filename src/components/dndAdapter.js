/** Translates the DnD library's DropResult into the domain's move-task command. */
export const toMove = ({ source, destination }) => ({
  source: { columnId: source.droppableId, index: source.index },
  destination: destination && { columnId: destination.droppableId, index: destination.index },
});
