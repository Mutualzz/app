import { InputDefault, Option, Select, Stack } from "@mutualzz/ui-web";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { type KeyboardEvent, useState } from "react";
import { useTranslation } from "react-i18next";

interface Category {
  id: string;
  title: string;
}

interface Props {
  search: string;
  onSearchChange: (value: string) => void;
  categories: Category[];
  onCategoryJump: (categoryId: string) => void;
}

export function PermissionEditorControls({
  search,
  onSearchChange,
  categories,
  onCategoryJump
}: Props) {
  const { t } = useTranslation("space");
  const [jumpValue, setJumpValue] = useState("");

  const handleSearchKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") onSearchChange("");
  };

  const handleCategoryJump = (value: string | number | (string | number)[]) => {
    if (Array.isArray(value) || typeof value !== "string" || !value) return;

    onCategoryJump(value);
    setJumpValue("");
  };

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={3}
      flex={1}
      minWidth={0}
    >
      <InputDefault
        type="text"
        placeholder={t("roles.permissions.searchPlaceholder")}
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        onKeyDown={handleSearchKey}
        startDecorator={<MagnifyingGlassIcon />}
        fullWidth
        style={{ flex: 1, minWidth: 0 }}
      />

      {categories.length > 1 && (
        <Select
          placeholder={t("roles.permissions.jumpToCategory")}
          value={jumpValue}
          onValueChange={handleCategoryJump}
          color="neutral"
          variant="soft"
          size="sm"
          style={{ width: "auto", flexShrink: 0 }}
        >
          {categories.map((category) => (
            <Option key={category.id} value={category.id}>
              {category.title}
            </Option>
          ))}
        </Select>
      )}
    </Stack>
  );
}
