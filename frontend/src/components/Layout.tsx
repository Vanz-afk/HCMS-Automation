import React, { ReactNode } from "react"

/**
 * ===========================================================================
 * LAYOUT COMPONENTS - Reusable building blocks for consistent spacing
 * ===========================================================================
 * These components enforce consistent margins, padding, and widths across
 * the application to create a cohesive, modern design system.
 */

interface ContainerProps {
  children: ReactNode
  className?: string
}

/**
 * Container: Main content wrapper
 * - Centers content with max-width
 * - Provides consistent horizontal padding on all screen sizes
 * - Use this as the outermost wrapper for page content
 */
export const Container: React.FC<ContainerProps> = ({ children, className = "" }) => (
  <div className={`mx-auto w-full max-w-6xl px-6 sm:px-8 md:px-10 ${className}`}>
    {children}
  </div>
)

interface SectionProps {
  children: ReactNode
  className?: string
  title?: ReactNode
  subtitle?: ReactNode
}

/**
 * Section: Grouped content block
 * - Provides consistent spacing between sections
 * - Optional title and subtitle
 * - Use for logical groupings of related content
 */
export const Section: React.FC<SectionProps> = ({ children, className = "", title, subtitle }) => (
  <section className={`space-y-4 md:space-y-6 ${className}`}>
    {title && (
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-slate-100">{title}</h2>
        {subtitle && <p className="text-slate-400 text-sm md:text-base mt-1">{subtitle}</p>}
      </div>
    )}
    {children}
  </section>
)

interface CardProps {
  children: ReactNode
  className?: string
  noPadding?: boolean
}

/**
 * Card: Contained, visually distinct component
 * - Rounded corners, subtle shadow, border
 * - Consistent internal padding
 * - Use for form sections, data displays, etc.
 */
export const Card: React.FC<CardProps> = ({ children, className = "", noPadding = false }) => (
  <div
    className={`
      rounded-xl border border-slate-700 bg-slate-800 shadow-lg
      ${noPadding ? "" : "p-5 md:p-6"}
      transition-all hover:shadow-xl hover:border-slate-600
      ${className}
    `}
  >
    {children}
  </div>
)

interface GridProps {
  children: ReactNode
  cols?: 1 | 2 | 3 | 4
  className?: string
}

/**
 * Grid: Responsive grid layout
 * - Automatically stacks on mobile, expands on larger screens
 * - Consistent gap between items
 */
export const Grid: React.FC<GridProps> = ({ children, cols = 2, className = "" }) => {
  const colsClass = {
    1: "grid-cols-1",
    2: "md:grid-cols-2 grid-cols-1",
    3: "md:grid-cols-3 grid-cols-1",
    4: "md:grid-cols-4 grid-cols-1",
  }[cols]

  return <div className={`grid gap-4 md:gap-6 ${colsClass} ${className}`}>{children}</div>
}

interface FlexProps {
  children: ReactNode
  className?: string
  direction?: "row" | "col"
  justify?: "start" | "center" | "between" | "around"
  align?: "start" | "center" | "end"
  gap?: "sm" | "md" | "lg"
}

/**
 * Flex: Flexible layout utility
 * - Common flexbox configurations
 * - Use for alignment of buttons, icons, etc.
 */
export const Flex: React.FC<FlexProps> = ({
  children,
  className = "",
  direction = "row",
  justify = "start",
  align = "start",
  gap = "md",
}) => {
  const dirClass = direction === "row" ? "flex-row" : "flex-col"
  const justifyClass = {
    start: "justify-start",
    center: "justify-center",
    between: "justify-between",
    around: "justify-around",
  }[justify]
  const alignClass = {
    start: "items-start",
    center: "items-center",
    end: "items-end",
  }[align]
  const gapClass = { sm: "gap-2", md: "gap-4", lg: "gap-6" }[gap]

  return <div className={`flex ${dirClass} ${justifyClass} ${alignClass} ${gapClass} ${className}`}>{children}</div>
}

interface SpacerProps {
  size?: "sm" | "md" | "lg" | "xl"
  horizontal?: boolean
}

/**
 * Spacer: Consistent spacing utility
 * - Use to create vertical or horizontal whitespace
 * - Sizes map to Tailwind spacing scale
 */
export const Spacer: React.FC<SpacerProps> = ({ size = "md", horizontal = false }) => {
  const sizeClass = {
    sm: horizontal ? "w-3" : "h-3",
    md: horizontal ? "w-4" : "h-4",
    lg: horizontal ? "w-6" : "h-6",
    xl: horizontal ? "w-8" : "h-8",
  }[size]

  return <div className={sizeClass} />
}

interface PageHeaderProps {
  icon?: ReactNode
  title: string
  subtitle?: string
  action?: ReactNode
}

/**
 * PageHeader: Consistent header styling
 * - Icon + title + optional action button
 * - Used at the top of major sections
 */
export const PageHeader: React.FC<PageHeaderProps> = ({ icon, title, subtitle, action }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div className="flex items-center gap-3">
      {icon && <div className="flex-shrink-0">{icon}</div>}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-100">{title}</h1>
        {subtitle && <p className="text-slate-400 text-sm md:text-base mt-1">{subtitle}</p>}
      </div>
    </div>
    {action && <div className="flex-shrink-0">{action}</div>}
  </div>
)
