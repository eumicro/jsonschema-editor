import {
  Children,
  cloneElement,
  isValidElement,
  useId,
  type ReactElement,
  type ReactNode,
} from "react";
import { JseLabel } from "../atoms/JseLabel.js";

export interface JseFormFieldProps {
  label?: string;
  boolean?: boolean;
  children: ReactNode;
}

function isLabelableControl(element: ReactElement): boolean {
  const type = element.type;
  if (type === "input" || type === "select" || type === "textarea") {
    return true;
  }
  const props = element.props as Record<string, unknown>;
  return "modelValue" in props;
}

function withControlId(children: ReactNode, id: string): ReactNode {
  let assigned = false;

  function walk(node: ReactNode): ReactNode {
    return Children.map(node, (child) => {
      if (!isValidElement(child) || assigned) return child;
      const element = child as ReactElement<{
        id?: string;
        children?: ReactNode;
      }>;
      if (isLabelableControl(element)) {
        assigned = true;
        return cloneElement(element, {
          id: element.props.id ?? id,
        });
      }
      if (element.props.children != null) {
        return cloneElement(element, { children: walk(element.props.children) });
      }
      return child;
    });
  }

  return walk(children);
}

export function JseFormField({ label, boolean, children }: JseFormFieldProps) {
  const fieldId = useId();
  const labelledChildren = withControlId(children, fieldId);

  return (
    <div
      className={[
        "jse-attribute-control",
        boolean ? "jse-attribute-control--boolean" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {boolean ? (
        <>
          {labelledChildren}
          {label ? <JseLabel htmlFor={fieldId}>{label}</JseLabel> : null}
        </>
      ) : (
        <>
          {label ? <JseLabel htmlFor={fieldId}>{label}</JseLabel> : null}
          {labelledChildren}
        </>
      )}
    </div>
  );
}
