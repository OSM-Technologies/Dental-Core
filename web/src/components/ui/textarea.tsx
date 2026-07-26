import * as React from "react"

import { textareaControlClassName } from "@/components/ui/form-control"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        textareaControlClassName,
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
