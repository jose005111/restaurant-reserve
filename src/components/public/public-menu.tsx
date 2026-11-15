import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Eye, MapPin, Plus, Search, Sparkles, UtensilsCrossed } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { Variants } from 'motion/react'
import { cn } from 'cn'
import { PublicCart } from './public-cart'
import { ProductDetailSheet } from './product-detail-sheet'
import { EMPTY_CART, useCartStore } from '@/stores/cart-store'
import { applyBranding, resetBranding } from '@/lib/branding'
import { applyTheme, useThemeStore } from '@/stores/theme-store'
import { usePublicMenu } from '@/hooks/use-menu'
import type { PublicMenu } from '@/types/api'
import { Button } from '@/components/ui/button'
import { MotionButton } from '@/components/ui/motion-button'
import { SearchableSelect } from '@/components/ui/searchable-select'
import { Skeleton } from '@/components/ui/skeleton'

export function PublicMenuPage({ token }: { token: string }) {
  const navigate = useNavigate()
  const query = usePublicMenu(token)
  if (query.isPending)
    return (
      <main
        className="mx-auto min-h-dvh max-w-3xl space-y-4 p-4"
        role="status"
        aria-label="A carregar menu"
      >
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="h-64 w-full" />
      </main>
    )
  if (query.isError || !query.data)
    return (
      <main
        className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 p-6"
        role="alert"
      >
        <h1 className="text-xl font-semibold">Não foi possível abrir o menu</h1>
        <p className="text-muted-foreground">
          O link pode ter expirado ou o restaurante pode estar indisponível.
          Confirma o QR code com a equipa.
        </p>
        <Button onClick={() => void query.refetch()}>Tentar novamente</Button>
      </main>
    )
  return (
    <PublicMenuView
      key={token}
      token={token}
      menu={query.data}
      onOrderCreated={(code) =>
        navigate({ to: '/orders/$publicCode', params: { publicCode: code } })
      }
    />
  )
}

function usePublicBranding(menu: PublicMenu) {
  useEffect(() => {
    const oldTitle = document.title
    const originalStyles = document.documentElement.getAttribute('style')
    const previousIcon =
      document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    const oldHref = previousIcon?.getAttribute('href')
    const icon = previousIcon ?? document.createElement('link')
    if (!previousIcon) {
      icon.rel = 'icon'
      document.head.append(icon)
    }
    applyBranding(menu.branding)
    applyTheme(
      menu.branding.themeMode === 'DARK'
        ? 'dark'
        : menu.branding.themeMode === 'LIGHT'
          ? 'light'
          : 'system',
    )
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    const updateSystem = () => {
      if (menu.branding.themeMode === 'SYSTEM') applyTheme('system')
    }
    media?.addEventListener('change', updateSystem)
    document.title = menu.restaurant.name
    if (menu.branding.faviconUrl) icon.href = menu.branding.faviconUrl
    return () => {
      media?.removeEventListener('change', updateSystem)
      document.title = oldTitle
      if (previousIcon) {
        if (oldHref === null || oldHref === undefined)
          icon.removeAttribute('href')
        else icon.setAttribute('href', oldHref)
      } else icon.remove()
      resetBranding()
      if (originalStyles === null)
        document.documentElement.removeAttribute('style')
      else document.documentElement.setAttribute('style', originalStyles)
      applyTheme(useThemeStore.getState().theme)
    }
  }, [menu])
}
export function PublicMenuView({
  menu,
  token,
  onOrderCreated,
}: {
  menu: PublicMenu
  token: string
  onOrderCreated?: (code: string) => Promise<void> | void
}) {
  usePublicBranding(menu)
  const cart = useCartStore((state) => state.carts[token] ?? EMPTY_CART)
  const add = useCartStore((state) => state.add)
  const setDetails = useCartStore((state) => state.setDetails)
  const submitting = useCartStore((state) => Boolean(state.inFlight[token]))
  const reduceMotion = useReducedMotion()
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [selectedItem, setSelectedItem] = useState<
    PublicMenu['categories'][number]['items'][number] | null
  >(null)
  const listVariants: Variants = {
    hidden: {},
    show: {
      transition: { staggerChildren: reduceMotion ? 0 : 0.045 },
    },
  }
  const cardVariants: Variants = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 14 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0 : 0.28, ease: 'easeOut' },
    },
  }
  const canAddItem = (id: string) => {
    const quantity =
      cart.lines.find((line) => line.menuItemId === id)?.quantity ?? 0
    return !(
      Boolean(cart.pending) ||
      submitting ||
      quantity >= 99 ||
      (cart.lines.length >= 50 &&
        !cart.lines.some((line) => line.menuItemId === id))
    )
  }
  const categoryOptions = [
    { key: 'all', name: '', label: 'Todas' },
    ...menu.categories.map((current, index) => ({
      key: `${current.name}-${index}`,
      name: current.name,
      label: current.name,
    })),
  ]
  const categories = menu.categories
    .filter((current) => !category || current.name === category)
    .map((current) => ({
      ...current,
      items: current.items.filter((item) =>
        `${item.name} ${item.description ?? ''}`
          .toLocaleLowerCase('pt')
          .includes(search.trim().toLocaleLowerCase('pt')),
      ),
    }))
    .filter((current) => current.items.length > 0)
  const currency = new Intl.NumberFormat('pt-AO', {
    style: 'currency',
    currency: menu.restaurant.currency,
  })
  const dishCount = menu.categories.reduce(
    (total, current) => total + current.items.length,
    0,
  )
  return (
    <main className="mx-auto min-h-dvh max-w-4xl bg-background pb-32 text-foreground">
      <header className="overflow-hidden border-b bg-card">
        <div className="relative isolate aspect-[16/10] w-full sm:aspect-[3/1]">
          {menu.branding.bannerUrl ? (
            <img
              src={menu.branding.bannerUrl}
              alt={`Menu de ${menu.restaurant.name}`}
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/80 to-accent/70" />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-t from-primary/95 via-primary/35 to-transparent"
            aria-hidden="true"
          />
          <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 p-4 text-primary-foreground sm:p-6">
            {(menu.branding.logoUrl || menu.branding.logoDarkUrl) && (
              <>
                <img
                  src={menu.branding.logoUrl ?? menu.branding.logoDarkUrl!}
                  alt={`Logótipo de ${menu.restaurant.name}`}
                  className="size-16 shrink-0 rounded-2xl border border-primary-foreground/20 bg-background/90 object-contain p-1.5 shadow-xl dark:hidden sm:size-20"
                />
                <img
                  src={menu.branding.logoDarkUrl ?? menu.branding.logoUrl!}
                  alt={`Logótipo de ${menu.restaurant.name}`}
                  className="hidden size-16 shrink-0 rounded-2xl border border-primary-foreground/20 bg-background/90 object-contain p-1.5 shadow-xl dark:block sm:size-20"
                />
              </>
            )}
            <div className="min-w-0 pb-1">
              {menu.branding.welcomeTitle && (
                <p className="flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.18em] opacity-90">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  {menu.branding.welcomeTitle}
                </p>
              )}
              <h1 className="mt-0.5 truncate text-2xl font-bold tracking-tight sm:text-3xl">
                {menu.restaurant.name}
              </h1>
              {menu.branding.welcomeMessage && (
                <p className="mt-1 line-clamp-2 max-w-2xl text-sm leading-snug opacity-90">
                  {menu.branding.welcomeMessage}
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
          {menu.linkType === 'TABLE' ? (
            <p className="inline-flex min-h-9 items-center gap-2 rounded-full bg-muted px-3 text-sm font-medium">
              <MapPin className="size-4 text-primary" aria-hidden="true" />
              Mesa: {menu.table?.label ?? 'Confirma a mesa com a equipa'}
            </p>
          ) : (
            <div className="w-full space-y-2 rounded-xl border bg-background p-3">
              <label htmlFor="public-table" className="block text-sm font-medium">
                Escolhe a tua mesa
              </label>
              <SearchableSelect
                id="public-table"
                value={cart.tableId}
                disabled={Boolean(cart.pending) || submitting}
                onValueChange={(value) => setDetails(token, { tableId: value })}
                placeholder="Selecciona uma mesa"
                searchPlaceholder="Pesquisar mesa..."
                className="h-11"
                options={menu.tables.map((table) => ({ value: table.id, label: table.label }))}
              />
              <p className="text-xs text-muted-foreground">
                {menu.tables.length
                  ? 'Escolhe a mesa para onde devemos levar o teu pedido.'
                  : 'Não há mesas disponíveis. Contacta a equipa.'}
              </p>
            </div>
          )}
          <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium text-muted-foreground">
            <UtensilsCrossed className="size-3.5" aria-hidden="true" />
            {dishCount} {dishCount === 1 ? 'prato' : 'pratos'}
          </span>
        </div>
      </header>
      <div className="sticky top-0 z-20 space-y-3 border-b bg-background/90 p-4 backdrop-blur-md sm:px-6">
        <label className="relative block">
          <span className="sr-only">Pesquisar no menu</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="public-search"
            placeholder="Pesquisar pratos, bebidas..."
            className="h-11 w-full rounded-full border bg-muted/50 pl-10 pr-4 text-sm outline-none transition focus:border-primary focus:bg-background focus:ring-2 focus:ring-ring/30"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Categorias
          </p>
          <nav
            aria-label="Categorias do menu"
            className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
          >
            {categoryOptions.map((option) => {
              const active = category === option.name
              return (
                <button
                  key={option.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(option.name)}
                  className={cn(
                    'relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    active
                      ? 'text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:text-foreground',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="public-category-indicator"
                      className="absolute inset-0 rounded-full bg-primary shadow-sm"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 34,
                      }}
                    />
                  )}
                  <span className="relative z-10">{option.label}</span>
                </button>
              )
            })}
          </nav>
        </div>
      </div>
      <div className="space-y-10 p-4 sm:p-6">
        {categories.length === 0 && (
          <div className="rounded-2xl border border-dashed bg-card p-8 text-center">
            <UtensilsCrossed
              className="mx-auto mb-3 size-8 text-muted-foreground/60"
              aria-hidden="true"
            />
            <p className="text-muted-foreground">
              {menu.categories.length
                ? 'Nenhum prato corresponde à pesquisa.'
                : 'O menu ainda não tem pratos disponíveis. Contacta a equipa.'}
            </p>
          </div>
        )}
        {categories.map((current, index) => (
          <motion.section
            key={`${current.name}-${index}`}
            layout
            className="space-y-4"
          >
            <div className="flex items-end justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className="h-8 w-1.5 rounded-full bg-primary"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                    {current.name}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {current.items.length}{' '}
                    {current.items.length === 1 ? 'prato' : 'pratos'}
                  </p>
                </div>
              </div>
            </div>
            <motion.div
              className="grid gap-4 sm:grid-cols-2"
              variants={listVariants}
              initial="hidden"
              animate="show"
            >
              {current.items.map((item) => {
                const images = [...item.images].sort(
                  (a, b) =>
                    Number(b.isPrimary) - Number(a.isPrimary) ||
                    a.sortOrder - b.sortOrder,
                )
                return (
                  <motion.article
                    key={item.id}
                    layout
                    variants={cardVariants}
                    className="group flex flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm transition-shadow hover:shadow-xl"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                      {images.length > 0 ? (
                        <div className="flex h-full snap-x overflow-x-auto">
                          {images.map((image, imageIndex) => (
                            <img
                              key={`${image.url}-${imageIndex}`}
                              src={image.url}
                              alt={image.altText ?? item.name}
                              loading="lazy"
                              className="h-full w-full shrink-0 snap-center object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="grid h-full place-items-center bg-gradient-to-br from-muted to-accent/30">
                          <UtensilsCrossed
                            className="size-10 text-muted-foreground/50"
                            aria-hidden="true"
                          />
                        </div>
                      )}
                      <span className="absolute bottom-3 left-3 rounded-full bg-background/95 px-3 py-1 text-sm font-bold text-foreground shadow-md backdrop-blur">
                        {currency.format(item.priceCents / 100)}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div className="space-y-1">
                        <h3 className="text-lg font-semibold leading-tight">
                          {item.name}
                        </h3>
                        {item.description && (
                          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <div className="mt-auto flex gap-2">
                        <MotionButton
                          type="button"
                          variant="outline"
                          className="min-h-11 flex-1 rounded-full"
                          aria-label={`Ver detalhes de ${item.name}`}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setSelectedItem(item)}
                        >
                          <Eye className="size-4" />
                          Detalhes
                        </MotionButton>
                        <MotionButton
                          type="button"
                          className="min-h-11 flex-1 rounded-full"
                          aria-label={`Adicionar ${item.name} à lista`}
                          disabled={!canAddItem(item.id)}
                          whileTap={
                            canAddItem(item.id) ? { scale: 0.95 } : undefined
                          }
                          onClick={() => add(token, item)}
                        >
                          <Plus className="size-4" />
                          Adicionar
                        </MotionButton>
                      </div>
                    </div>
                  </motion.article>
                )
              })}
            </motion.div>
          </motion.section>
        ))}
      </div>
      <footer className="mt-4 border-t bg-card p-6 text-sm text-muted-foreground sm:p-8">
        <div className="mx-auto max-w-3xl space-y-4 text-center">
          {menu.restaurant.address && (
            <p className="flex items-center justify-center gap-2">
              <MapPin className="size-4" aria-hidden="true" />
              {menu.restaurant.address}
            </p>
          )}
          {menu.restaurant.phone && <p>Telefone: {menu.restaurant.phone}</p>}
          {menu.branding.whatsapp && <p>WhatsApp: {menu.branding.whatsapp}</p>}
          <div className="flex flex-wrap justify-center gap-2">
            {(
              [
                ['Instagram', menu.branding.instagramUrl],
                ['Facebook', menu.branding.facebookUrl],
                ['Website', menu.branding.websiteUrl],
              ] as const
            )
              .filter(([, url]) => url && /^https:\/\//i.test(url))
              .map(([label, url]) => (
                <a
                  key={label}
                  href={url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border px-3 py-1.5 font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {label}
                </a>
              ))}
          </div>
          {menu.branding.footerText && <p>{menu.branding.footerText}</p>}
        </div>
      </footer>
      <ProductDetailSheet
        item={selectedItem}
        money={currency}
        disabled={selectedItem ? !canAddItem(selectedItem.id) : true}
        onClose={() => setSelectedItem(null)}
        onAdd={() => {
          if (!selectedItem) return
          add(token, selectedItem)
          setSelectedItem(null)
        }}
      />
      <PublicCart token={token} menu={menu} onCreated={onOrderCreated} />
    </main>
  )
}
