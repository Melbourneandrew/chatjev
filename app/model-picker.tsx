"use client";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";
import { isModel, modelNames, type Model } from "../lib/models";

export function ModelPicker({
  model,
  models,
  onChange,
  disabled,
}: {
  model?: Model;
  models: Model[];
  onChange: (model: Model) => void;
  disabled: boolean;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger
        className="model-trigger"
        disabled={disabled || !model}
        aria-label={
          model ? "Decision model, " + modelNames[model] : "Models unavailable"
        }
      >
        {model ? modelNames[model] : "Models unavailable"}{" "}
        <ChevronDown size={13} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          className="model-menu"
          side="top"
          align="start"
          sideOffset={7}
          collisionPadding={10}
          aria-label="Decision model"
        >
          <Menu.RadioGroup
            value={model}
            onValueChange={(value) => {
              if (isModel(value)) onChange(value);
            }}
          >
            {models.map((key) => (
              <Menu.RadioItem className="model-option" key={key} value={key}>
                {modelNames[key]}
                <Menu.ItemIndicator>
                  <Check size={14} />
                </Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
