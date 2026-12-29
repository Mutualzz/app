import { FileDropZone } from "@components/FileDropZone";
import {
  type APICheckboxGroupField,
  type APIChoiceOption,
  type APIColorField,
  type APIFileField,
  type APIModalField,
  type APIRadioField,
  type APITextField,
  ComponentType,
  ModalFieldStyle
} from "@mutualzz/types";
import { type ColorLike, colorLikeToHex } from "@mutualzz/ui-core";
import {
  Button,
  Checkbox,
  CheckboxGroup,
  Input,
  Radio,
  RadioGroup,
  Stack,
  Textarea,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { PaletteIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import { formatBytes } from "@utils/formatBytes";
import { type PropsWithChildren, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  acceptFor,
  type FieldAnswer,
  findCountProblem,
  isAllowedFile,
  isTooShort
} from "./botModalAnswers";
import { DateField } from "./DateField";
import { EmojiField } from "./EmojiField";
import { SelectMenu } from "./SelectMenu";

const FIRST_COLOR = "#5865f2";

interface FieldProps<Field extends APIModalField> {
  field: Field;
  answer: FieldAnswer;
  onChange: (answer: FieldAnswer) => void;
}

interface Props extends FieldProps<APIModalField> {
  channel: Channel | null | undefined;
  autoFocus: boolean;
}

interface ShellProps extends PropsWithChildren {
  field: APIModalField;
  inputId?: string;
  problem?: string | null;
  onClear?: () => void;
}

const FieldLabel = ({ field }: { field: APIModalField }) => (
  <Typography fontWeight={500} level="body-md">
    {field.label}{" "}
    {field.required && (
      <Typography variant="plain" color="danger">
        *
      </Typography>
    )}
  </Typography>
);

const FieldShell = ({
  field,
  inputId,
  problem,
  onClear,
  children
}: ShellProps) => {
  const { t: tCommon } = useTranslation("common");
  const { theme } = useTheme();

  return (
    <Stack direction="column" spacing={1} width="100%">
      <Stack direction="row" alignItems="center" spacing={2}>
        <Stack flex={1}>
          <label htmlFor={inputId}>
            <FieldLabel field={field} />
          </label>
        </Stack>
        {onClear && (
          <Button
            type="button"
            size="sm"
            variant="plain"
            color="neutral"
            onClick={onClear}
          >
            {tCommon("clear")}
          </Button>
        )}
      </Stack>
      {field.description && (
        <Typography level="body-sm" textColor="muted">
          {field.description}
        </Typography>
      )}
      {children}
      {problem && (
        <Typography level="body-sm" textColor={theme.colors.danger}>
          {problem}
        </Typography>
      )}
    </Stack>
  );
};

const TextField = ({
  field,
  answer,
  autoFocus,
  onChange
}: FieldProps<APITextField> & { autoFocus: boolean }) => {
  const { t } = useTranslation("chat");
  const inputId = useId();
  const value = String(answer.value ?? "");
  const problem = isTooShort(field, value)
    ? t("components.tooShort", { number: field.minLength })
    : null;

  const shared = {
    id: inputId,
    name: field.customId,
    required: field.required,
    autoFocus,
    placeholder: field.placeholder,
    maxLength: field.maxLength,
    value
  };

  return (
    <FieldShell field={field} inputId={inputId} problem={problem}>
      {field.style === ModalFieldStyle.Short ? (
        <Input
          {...shared}
          fullWidth
          textColor="primary"
          onChange={(event) => onChange({ value: event.target.value })}
        />
      ) : (
        <Textarea
          {...shared}
          minRows={3}
          maxRows={10}
          onChange={(event) => onChange({ value: event.target.value })}
        />
      )}
    </FieldShell>
  );
};

const ChoiceLabel = ({ option }: { option: APIChoiceOption }) => (
  <Stack direction="column">
    <Typography level="body-sm">{option.label}</Typography>
    {option.description && (
      <Typography level="body-xs" textColor="muted">
        {option.description}
      </Typography>
    )}
  </Stack>
);

const RadioField = ({ field, answer, onChange }: FieldProps<APIRadioField>) => (
  <FieldShell
    field={field}
    onClear={!field.required && answer.value ? () => onChange({}) : undefined}
  >
    <RadioGroup
      orientation="vertical"
      value={answer.value ?? ""}
      onChange={(_event, value) => onChange({ value })}
    >
      {field.options.map((option) => (
        <Radio
          key={option.value}
          variant="outlined"
          color={answer.value === option.value ? "primary" : "neutral"}
          value={option.value}
          label={<ChoiceLabel option={option} />}
        />
      ))}
    </RadioGroup>
  </FieldShell>
);

const CheckboxGroupField = ({
  field,
  answer,
  onChange
}: FieldProps<APICheckboxGroupField>) => {
  const { t } = useTranslation("chat");
  const values = answer.values ?? [];

  return (
    <FieldShell field={field} problem={findCountProblem(field, values, t)}>
      <CheckboxGroup
        orientation="vertical"
        spacing="md"
        value={values}
        onChange={(_event, nextValues) => onChange({ values: nextValues })}
      >
        {field.options.map((option) => (
          <Checkbox
            key={option.value}
            value={option.value}
            label={<ChoiceLabel option={option} />}
          />
        ))}
      </CheckboxGroup>
    </FieldShell>
  );
};

const ColorField = ({ field, answer, onChange }: FieldProps<APIColorField>) => {
  const { t } = useTranslation("chat");
  const { value } = answer;

  return (
    <FieldShell
      field={field}
      onClear={!field.required && value ? () => onChange({}) : undefined}
    >
      {value ? (
        <Input
          type="color"
          name={field.customId}
          aria-label={field.label}
          textColor="primary"
          fullWidth
          value={value as ColorLike}
          onChange={(color: ColorLike) => {
            const hexColor = colorLikeToHex(color)?.slice(0, 7);
            if (hexColor) onChange({ value: hexColor });
          }}
        />
      ) : (
        <Button
          type="button"
          size="sm"
          variant="outlined"
          color="neutral"
          startDecorator={<PaletteIcon weight="fill" />}
          css={{ alignSelf: "flex-start" }}
          onClick={() => onChange({ value: FIRST_COLOR })}
        >
          {t("components.pickColor")}
        </Button>
      )}
    </FieldShell>
  );
};

const FileField = ({ field, answer, onChange }: FieldProps<APIFileField>) => {
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const inputRef = useRef<HTMLInputElement>(null);
  const files = answer.files ?? [];
  const isFull = files.length >= field.maxValues;

  const addFiles = (added: FileList | File[]) =>
    onChange({
      files: [
        ...files,
        ...[...added].filter((file) => isAllowedFile(field, file))
      ].slice(0, field.maxValues)
    });

  return (
    <FieldShell
      field={field}
      problem={files.length > 0 ? findCountProblem(field, files, t) : null}
    >
      <FileDropZone
        direction="column"
        spacing={1.5}
        width="100%"
        enabled={!isFull}
        onDropFiles={addFiles}
      >
        <input
          ref={inputRef}
          type="file"
          hidden
          multiple={field.maxValues > 1}
          accept={acceptFor(field)}
          onChange={(event) => {
            if (event.target.files) addFiles(event.target.files);
            event.target.value = "";
          }}
        />
        {files.map((file, index) => (
          <Stack
            key={`${file.name}-${index}`}
            direction="row"
            alignItems="center"
            spacing={2}
          >
            <Typography
              level="body-sm"
              flex={1}
              minWidth={0}
              whiteSpace="nowrap"
              css={{ overflow: "hidden", textOverflow: "ellipsis" }}
            >
              {file.name}
            </Typography>
            <Typography level="body-xs" textColor="muted">
              {formatBytes(file.size)}
            </Typography>
            <Button
              type="button"
              size="sm"
              variant="plain"
              color="danger"
              aria-label={`${tCommon("remove")} ${file.name}`}
              onClick={() =>
                onChange({
                  files: files.filter((_file, position) => position !== index)
                })
              }
            >
              {tCommon("remove")}
            </Button>
          </Stack>
        ))}
        <Button
          type="button"
          size="sm"
          variant="outlined"
          color="neutral"
          disabled={isFull}
          startDecorator={<UploadSimpleIcon weight="bold" />}
          css={{ alignSelf: "flex-start" }}
          onClick={() => inputRef.current?.click()}
        >
          {t("components.chooseFiles", { number: field.maxValues })}
        </Button>
      </FileDropZone>
    </FieldShell>
  );
};

export const BotModalField = ({
  field,
  answer,
  channel,
  autoFocus,
  onChange
}: Props) => {
  switch (field.type) {
    case ComponentType.TextInput:
      return (
        <TextField
          field={field}
          answer={answer}
          autoFocus={autoFocus}
          onChange={onChange}
        />
      );
    case ComponentType.RadioGroup:
      return <RadioField field={field} answer={answer} onChange={onChange} />;
    case ComponentType.CheckboxGroup:
      return (
        <CheckboxGroupField field={field} answer={answer} onChange={onChange} />
      );
    case ComponentType.Checkbox:
      return (
        <Checkbox
          checked={answer.value === true}
          label={
            <Stack direction="column">
              <FieldLabel field={field} />
              {field.description && (
                <Typography level="body-sm" textColor="muted">
                  {field.description}
                </Typography>
              )}
            </Stack>
          }
          onChange={(event) => onChange({ value: event.target.checked })}
        />
      );
    case ComponentType.ColorPicker:
      return <ColorField field={field} answer={answer} onChange={onChange} />;
    case ComponentType.FileUpload:
      return <FileField field={field} answer={answer} onChange={onChange} />;
    case ComponentType.DatePicker:
      return (
        <FieldShell field={field}>
          <DateField
            picker={field}
            value={String(answer.value ?? "")}
            label={field.label}
            onChange={(value) => onChange({ value })}
          />
        </FieldShell>
      );
    case ComponentType.EmojiPicker:
      return (
        <FieldShell
          field={field}
          onClear={
            !field.required && answer.emoji ? () => onChange({}) : undefined
          }
        >
          <EmojiField
            emoji={answer.emoji ?? null}
            channel={channel}
            placeholder={field.placeholder}
            label={field.label}
            onPick={(emoji) => onChange({ emoji })}
          />
        </FieldShell>
      );
    default:
      return (
        <FieldShell field={field}>
          <SelectMenu
            menu={field}
            space={channel?.space}
            label={field.label}
            fullWidth
            canBeEmpty={!field.required}
            onPick={(values) => onChange({ values })}
          />
        </FieldShell>
      );
  }
};
