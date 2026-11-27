import { Plus, X } from 'lucide-react';
import { DragHandleDots } from './admin/DragHandleDots';
import { motion } from 'motion/react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useAuth } from '../lib/auth';
import { useContent } from '../lib/content';
import { useExperience, type ExperienceItem } from '../lib/experience';
import { EditableText } from './admin/EditableText';
import { CvEntries } from './CvEntries';
import { splitEntries } from '../lib/cv';
import { FONT } from '../lib/type';

export function ExperienceList() {
  const { isAdmin } = useAuth();
  const { items, addItem, removeItem, reorderItems } = useExperience();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleAdd = async () => {
    try {
      await addItem();
    } catch (err) {
      alert('추가 실패: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleRemove = async (id: string) => {
    if (!confirm('이 항목을 삭제할까요?')) return;
    try {
      await removeItem(id);
    } catch (err) {
      alert('삭제 실패: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = items.findIndex((i) => i.id === active.id);
    const newIdx = items.findIndex((i) => i.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;
    try {
      await reorderItems(oldIdx, newIdx);
    } catch (err) {
      alert('순서 변경 실패: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const renderedItems = items.map((item) => (
    <ExperienceRow
      key={item.id}
      item={item}
      isAdmin={isAdmin}
      onRemove={() => handleRemove(item.id)}
    />
  ));

  return (
    <div className="border-t border-[#E5E5E5]">
      {isAdmin ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            {renderedItems}
          </SortableContext>
        </DndContext>
      ) : (
        renderedItems
      )}
      {isAdmin && (
        <motion.button
          type="button"
          onClick={handleAdd}
          className="mt-4 w-full flex items-center justify-center gap-2 py-3 border border-dashed border-[#DDDDDD] rounded text-[#999999] hover:text-[#0057FF] hover:border-[#0057FF] transition-colors duration-200"
          style={{
            fontFamily: "Inter, 'Pretendard Variable', Pretendard, sans-serif",
            fontWeight: 400,
            fontSize: '13px',
            letterSpacing: '0.03em',
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Plus size={14} />
          <span>경력 / 학력 추가</span>
        </motion.button>
      )}
    </div>
  );
}

function ExperienceRow({
  item,
  isAdmin,
  onRemove,
}: {
  item: ExperienceItem;
  isAdmin: boolean;
  onRemove: () => void;
}) {
  const { get, getRaw } = useContent();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: !isAdmin });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 30 : undefined,
  };

  const category = getRaw(`experience.${item.id}.year`, item.year);
  const detail = get(`experience.${item.id}.detail`, '');
  const showDetail = isAdmin || detail.length > 0;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group/item relative flex items-start gap-3 border-b border-[#E5E5E5] py-6"
    >
      {isAdmin && (
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="mt-1 flex-shrink-0 touch-none text-[#BBBBBB] transition-colors hover:text-[#0057FF]"
          style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
          aria-label="드래그로 순서 변경"
          title="드래그로 순서 변경"
        >
          <DragHandleDots size={18} />
        </button>
      )}

      <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-[130px_minmax(0,1fr)] sm:gap-6">
        <EditableText
          contentKey={`experience.${item.id}.year`}
          defaultValue={item.year}
          placeholder="분류 (예: Career)"
          as="p"
          className="block text-[#555]"
          style={{
            fontFamily: FONT,
            fontWeight: 600,
            fontSize: '13px',
            lineHeight: '24px',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
          }}
        />

        <div className="min-w-0">
          <EditableText
            contentKey={`experience.${item.id}.title`}
            defaultValue={item.title}
            placeholder="한 줄에 하나씩 입력하세요"
            as="div"
            multiline
            className="block text-[#1A1A1A]"
            style={{ fontFamily: FONT, fontWeight: 500, fontSize: '15px', lineHeight: '24px' }}
            toDraft={(value) => splitEntries(value, category).join('\n')}
            render={(value) => <CvEntries value={value} category={category} />}
            hint="한 줄에 하나씩 적으세요. 줄 앞의 날짜(2025.03 ~ 2025.12)는 자동으로 정렬됩니다."
          />
          {showDetail && (
            <EditableText
              contentKey={`experience.${item.id}.detail`}
              defaultValue=""
              placeholder="추가 설명 (선택)"
              as="div"
              multiline
              className="mt-2 block text-[#4A4A4A]"
              style={{
                fontFamily: FONT,
                fontWeight: 400,
                fontSize: '14px',
                lineHeight: 1.7,
                whiteSpace: 'pre-line',
              }}
            />
          )}
        </div>
      </div>

      {isAdmin && (
        <button
          type="button"
          onClick={onRemove}
          className="ed-hover flex-shrink-0 p-1.5 text-[#999999] opacity-0 transition-opacity duration-200 hover:text-[#D00] group-hover/item:opacity-100"
          aria-label="삭제"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
