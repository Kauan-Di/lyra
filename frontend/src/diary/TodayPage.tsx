import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { AddPage } from './AddPage.tsx'
import { AddSheet } from './AddSheet.tsx'
import { CalendarSheet } from './CalendarSheet.tsx'
import { DateStrip } from './DateStrip.tsx'
import { DayCalendar } from './DayCalendar.tsx'
import { DayPanel } from './DayPanel.tsx'
import { DaySkeleton } from './DaySkeleton.tsx'
import { DaySummary } from './DaySummary.tsx'
import { TODAY_HASH } from './dayRoutes.ts'
import { formatFullDate, shiftDay, todayIso } from './dates.ts'
import { chooseMealOption, type DiaryEntry } from './diaryApi.ts'
import { losesChangesOnSwitch } from './diaryFormat.ts'
import { MealCard, type Marking } from './MealCard.tsx'
import { mealForHour } from './meals.ts'
import { EntrySheet } from './EntrySheet.tsx'
import { pickSwap, type PickedSwap } from './entryChange.ts'
import { SwapPage } from './SwapPage.tsx'
import { useDayPage } from './useDayPage.ts'
import { revealKeyOf, useDiaryDay, type LoadedDay } from './useDiaryDay.ts'
import { errorMessage } from '../http.ts'
import { flushPendingWrites, writeOrQueue, type PendingWrite } from '../offline/pendingWrites.ts'
import { ENTER_CLASS } from '../useDirection.ts'
import { useIsDesktop, useIsWide } from '../useIsDesktop.ts'
import { useShownResource } from '../useShownResource.ts'

export function TodayPage() {
  const [date, setDate] = useState<string>(() => todayIso())
  const [selected, setSelected] = useState<DiaryEntry | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [swap, setSwap] = useState<PickedSwap | null>(null)
  const { day, reload, fill, showMark, showDay } = useDiaryDay(date)
  const [markFailure, setMarkFailure] = useState<string | null>(null)
  const isWide = useIsWide()
  const isDesktop = useIsDesktop()
  const { openPage, askedMeal, open, close } = useDayPage()
  const hasNothingToSwap = openPage === 'trocar' && !isEditing
  const isToday = date === todayIso()
  const isLoading = day.status === 'loading'
  const mealNames = day.status === 'success' ? day.data.day.meals.map((meal) => meal.name) : []

  const visible = useShownResource(day, revealKeyOf)
  const statusOfDate = visible?.data.day.date === date ? visible.data.day.status : null

  useEffect(() => {
    if (hasNothingToSwap) window.location.replace(TODAY_HASH)
  }, [hasNothingToSwap])

  function edit(entry: DiaryEntry) {
    setSelected(entry)
    setSwap(null)
    setIsEditing(true)
  }

  function openSwapPage() {
    setSwap(null)
    open('trocar')
  }

  function showChanged() {
    setIsEditing(false)
    reload()
  }

  function add(mealName: string) {
    open('adicionar', { isOverlay: isDesktop, meal: mealName })
  }

  function showAdded() {
    close()
    reload()
  }

  function addNow() {
    add(mealForHour(new Date().getHours()))
  }

  function mark(write: PendingWrite) {
    setMarkFailure(null)
    showMark(write)
    void writeOrQueue(write)
      .catch((cause: unknown) => setMarkFailure(errorMessage(cause)))
      .finally(reload)
  }

  async function chooseOption(mealName: string, optionName: string) {
    await flushPendingWrites()
    showDay(await chooseMealOption(date, mealName, optionName))
    reload()
  }

  const markingActions: Marking = {
    onMeal: (mealName, eaten) => mark({ kind: 'meal-eaten', date, mealName, eaten }),
    onEntry: (entry, eaten) => mark({ kind: 'entry-eaten', date: entry.date, entryId: entry.id, eaten }),
  }

  if (openPage === 'adicionar' && !isDesktop) {
    return <AddPage date={date} mealName={askedMeal} mealNames={mealNames} onBack={close} onAdded={showAdded} />
  }

  if (openPage === 'trocar' && isEditing && selected) {
    return (
      <SwapPage
        foodName={selected.foodName}
        onBack={close}
        onSelect={(food) => {
          setSwap(pickSwap(food))
          close()
        }}
      />
    )
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 md:pb-6 lg:max-w-6xl">
      <PageHeader title={isToday ? 'Hoje' : 'Diário'} subtitle={formatFullDate(date)}>
        <Button variant="outline" size="icon" className="hidden lg:inline-flex" onClick={() => setDate(shiftDay(date, -1))}>
          <ChevronLeft aria-hidden />
          <span className="sr-only">Dia anterior</span>
        </Button>
        <Button variant="outline" size="icon" className="hidden lg:inline-flex" onClick={() => setDate(shiftDay(date, 1))}>
          <ChevronRight aria-hidden />
          <span className="sr-only">Próximo dia</span>
        </Button>
        {!isWide && <CalendarSheet date={date} statusOfDate={statusOfDate} onChange={setDate} />}
        {!isToday && (
          <Button variant="outline" onClick={() => setDate(todayIso())}>
            Voltar para hoje
          </Button>
        )}
      </PageHeader>
      {isWide && visible && visible.data.day.meals.length > 0 && (
        <div aria-busy={isLoading} className="transition-opacity aria-busy:opacity-60">
          <DayPanel day={visible.data.day} />
        </div>
      )}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1.6fr)_minmax(19rem,1fr)] lg:items-start lg:gap-6">
        <div className="flex flex-col gap-5">
          {!isWide && <DateStrip date={date} statusOfDate={statusOfDate} onChange={setDate} />}
          {isLoading && visible === null && (
            <DaySkeleton label="Carregando o dia" withSummary={!isWide} />
          )}
          {day.status === 'error' && (
            <div className="flex flex-col gap-3">
              <ErrorAlert title="Não foi possível carregar o dia">{day.message}</ErrorAlert>
              <Button variant="outline" onClick={reload}>
                Tentar de novo
              </Button>
            </div>
          )}
          {markFailure && <ErrorAlert title="Não foi possível marcar">{markFailure}</ErrorAlert>}
          {visible && (
            <div
              key={visible.key}
              aria-busy={isLoading}
              inert={isLoading}
              className={`flex flex-col gap-4 transition-opacity aria-busy:opacity-60 ${visible.direction ? ENTER_CLASS[visible.direction] : ''}`}
            >
              <DayContent
                loaded={visible.data}
                isWide={isWide}
                onFill={fill}
                onSelect={edit}
                onAdd={add}
                onAddNow={addNow}
                marking={markingActions}
                onChooseOption={chooseOption}
              />
            </div>
          )}
        </div>
        {isWide && (
          <aside className="sticky top-6">
            <DayCalendar date={date} statusOfDate={statusOfDate} onChange={setDate} />
          </aside>
        )}
      </div>
      <EntrySheet
        entry={selected}
        swap={swap}
        onSwap={setSwap}
        isOpen={isEditing}
        onClose={() => setIsEditing(false)}
        onChanged={showChanged}
        onOpenSwapPage={isDesktop ? undefined : openSwapPage}
      />
      <AddSheet
        date={date}
        mealName={askedMeal}
        isOpen={isDesktop && openPage === 'adicionar'}
        mealNames={mealNames}
        onClose={close}
        onAdded={showAdded}
      />
    </div>
  )
}

type DayContentProps = {
  loaded: LoadedDay
  isWide: boolean
  onFill: () => void
  onSelect: (entry: DiaryEntry) => void
  onAdd: (mealName: string) => void
  onAddNow: () => void
  marking: Marking
  onChooseOption: (mealName: string, optionName: string) => Promise<void>
}

function DayContent({ loaded, isWide, onFill, onSelect, onAdd, onAddNow, marking, onChooseOption }: DayContentProps) {
  const { day, hasNoPlan, fillFailure } = loaded

  if (day.meals.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        {fillFailure && <ErrorAlert title="Não foi possível preencher o dia">{fillFailure}</ErrorAlert>}
        <Empty className="rounded-xl border bg-card">
          <EmptyHeader>
            <EmptyTitle>{hasNoPlan ? 'Nenhum plano ativo' : 'Nada registrado neste dia'}</EmptyTitle>
            <EmptyDescription>
              {hasNoPlan
                ? 'Ative um plano para o diário abrir preenchido com as suas refeições.'
                : 'Preencha com o plano e registre só o que mudar.'}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex flex-wrap justify-center gap-2">
              {hasNoPlan ? (
                <Button asChild>
                  <a href="#plano">Ir para o plano</a>
                </Button>
              ) : (
                <Button onClick={onFill}>Preencher com o plano</Button>
              )}
              <Button variant="outline" onClick={onAddNow}>
                Adicionar alimento
              </Button>
            </div>
          </EmptyContent>
        </Empty>
      </div>
    )
  }

  return (
    <>
      {!isWide && <DaySummary day={day} />}
      {day.meals.map((meal) => (
        <MealCard
          key={meal.name}
          meal={meal}
          onSelect={onSelect}
          onAdd={() => onAdd(meal.name)}
          marking={marking}
          losesChangesOnSwitch={losesChangesOnSwitch(day, meal.name)}
          onChooseOption={onChooseOption}
        />
      ))}
    </>
  )
}
