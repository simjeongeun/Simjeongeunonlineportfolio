/**
 * The vertical list of blocks on a page: a page's built-in sections plus the
 * modules added in admin mode, all reorderable together.
 */
import { useState, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { useAuth } from '../../lib/auth';
import { useContent } from '../../lib/content';
import { useProjectModules, MODULE_LABELS, type ModuleType } from '../../lib/project-modules';
import { reportSaveError } from '../../lib/errors';
import { applyOrder, parseIds } from '../admin/ordering';
import { ModuleRenderer } from './ModuleRenderer';
import { SortableModule } from './SortableModule';

export type FixedBlock = { id: string; label: string; node: ReactNode };

type ProjectModulesProps = {
  projectId: string;
  fixed?: FixedBlock[];
  className?: string;
};

const PALETTE = Object.keys(MODULE_LABELS) as ModuleType[];

export function ProjectModules({ projectId, fixed = [], className = '' }: ProjectModulesProps) {
  const { isAdmin } = useAuth();
  const { get, save } = useContent();
  const { modules, ready, addModule, removeModule, changeModuleType } =
    useProjectModules(projectId);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  if (!isAdmin && modules.length === 0 && fixed.length === 0) return null;

  const orderKey = `projects.${projectId}.blockOrder`;
  const ids = [...fixed.map((b) => b.id), ...modules.map((m) => m.id)];
  const order = applyOrder(parseIds(get(orderKey, '')), ids);

  const saveOrder = (next: string[]) => save({ [orderKey]: JSON.stringify(next) });

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    saveOrder(arrayMove(order, from, to));
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (!over || active.id === over.id) return;
    move(order.indexOf(String(active.id)), order.indexOf(String(over.id)));
  };

  const labelOf = (id: string) => {
    const block = fixed.find((b) => b.id === id);
    if (block) return block.label;
    const module = modules.find((m) => m.id === id);
    return module ? MODULE_LABELS[module.type] : '';
  };

  const blocks = order.map((id, index) => {
    const block = fixed.find((b) => b.id === id);
    const module = modules.find((m) => m.id === id);
    const content = block ? (
      block.node
    ) : module ? (
      <ModuleRenderer projectId={projectId} module={module} />
    ) : null;
    const spacing = block ? 'md:py-6' : '';

    if (!isAdmin) {
      return (
        <div key={id} className={spacing}>
          {content}
        </div>
      );
    }
    return (
      <SortableModule
        key={id}
        id={id}
        label={labelOf(id)}
        className={spacing}
        index={index}
        total={order.length}
        onMoveUp={() => move(index, index - 1)}
        onMoveDown={() => move(index, index + 1)}
        type={module?.type}
        onRemove={
          module
            ? () => {
                if (!confirm('이 모듈을 삭제할까요?')) return;
                removeModule(module.id).catch(reportSaveError);
              }
            : undefined
        }
        onChangeType={
          module
            ? (type) => {
                changeModuleType(module.id, type).catch(reportSaveError);
              }
            : undefined
        }
      >
        {content}
      </SortableModule>
    );
  });

  const list = <div className="space-y-16 md:space-y-20">{blocks}</div>;

  return (
    <div className={className}>
      {isAdmin ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis]}
          onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveId(null)}
        >
          <SortableContext items={order} strategy={verticalListSortingStrategy}>
            {list}
          </SortableContext>
          <DragOverlay dropAnimation={null}>
            {activeId ? (
              <div className="pointer-events-none rounded border border-[#0057FF] bg-white p-4 text-sm font-medium text-[#1A1A1A] shadow-2xl">
                “{labelOf(activeId)}” 이동 중
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        list
      )}

      {isAdmin && (
        <div className="mt-16 border-t border-dashed border-[#DDDDDD] pt-8">
          <p className="mb-4 text-xs text-[#6B6B6B]">
            모듈 추가 · 각 영역의 손잡이를 끌거나 화살표로 순서 변경
          </p>
          <div className="flex flex-wrap gap-2">
            {PALETTE.map((type) => (
              <button
                key={type}
                type="button"
                disabled={!ready}
                onClick={() => {
                  addModule(type).catch(reportSaveError);
                }}
                className="ed-chip"
              >
                <Plus size={13} />
                {MODULE_LABELS[type]}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
