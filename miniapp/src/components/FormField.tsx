import { Children, cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from "react";

const LABELABLE_TAGS = new Set(["input", "select", "textarea"]);

/** Finds the actual form control inside `node` (possibly nested in a wrapper div, e.g. an
 * absolutely-positioned badge sitting next to an input) and clones it with `controlProps`. */
function withControlProps(node: ReactNode, controlProps: Record<string, unknown>): ReactNode {
  if (!isValidElement(node)) {
    return node;
  }
  const element = node as ReactElement<{ children?: ReactNode }>;
  if (typeof element.type === "string" && LABELABLE_TAGS.has(element.type)) {
    return cloneElement(element, controlProps);
  }
  if (element.props.children) {
    return cloneElement(element, {
      children: Children.map(element.props.children, (child) => withControlProps(child, controlProps)),
    } as Partial<{ children: ReactNode }>);
  }
  return element;
}

interface FormFieldProps {
  label: ReactNode;
  hint?: string;
  error?: string;
  children: ReactElement;
}

/** A labelled form field: real <label htmlFor> wired to the input via useId(), with an
 * optional hint/error linked through aria-describedby. */
export function FormField({ label, hint, error, children }: FormFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label className="mb-1 block text-xs text-muted" htmlFor={id}>
        {label}
      </label>
      {withControlProps(children, { id, "aria-describedby": describedBy })}
      {hint ? (
        <p id={hintId} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="mt-1 text-xs text-warn">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** For non-input groups (segmented controls, chip/category/account pickers): a visible label
 * plus role="group" wired via aria-labelledby, instead of forcing them into FormField. */
export function FormFieldGroup({ label, children }: { label: ReactNode; children: ReactNode }) {
  const labelId = useId();
  return (
    <div>
      <p id={labelId} className="mb-1 text-xs text-muted">
        {label}
      </p>
      <div role="group" aria-labelledby={labelId}>
        {children}
      </div>
    </div>
  );
}
