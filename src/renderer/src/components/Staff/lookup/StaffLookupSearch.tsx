import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Input, Option, Select, Typography } from "@mutualzz/ui-web";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { ANY_FLAG, type StaffLookupFilter } from "./staffLookup";

interface Props {
  description: string;
  placeholder: string;
  maxLength: number;
  filter: StaffLookupFilter;
  flagOptions: readonly string[];
  onFilterChange: (filter: StaffLookupFilter) => void;
  onSubmit?: () => void;
}

export const StaffLookupSearch = ({
  description,
  placeholder,
  maxLength,
  filter,
  flagOptions,
  onFilterChange,
  onSubmit
}: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("staff");

  return (
    <Paper
      variant="soft"
      borderRadius={12}
      p={2}
      direction="column"
      spacing={1.25}
      elevation={app.settings?.preferEmbossed ? 2 : 0}
      boxShadow="none !important"
    >
      <Typography level="body-sm" css={{ opacity: 0.75 }}>
        {description}
      </Typography>
      <Input
        type="text"
        value={filter.query}
        maxLength={maxLength}
        onChange={(event) =>
          onFilterChange({ ...filter, query: event.target.value })
        }
        placeholder={placeholder}
        startDecorator={<MagnifyingGlassIcon />}
        onKeyDown={(event) => {
          if (event.key === "Enter") onSubmit?.();
        }}
      />
      <Select
        value={filter.flag}
        onValueChange={(value) =>
          onFilterChange({ ...filter, flag: String(value) })
        }
      >
        <Option value={ANY_FLAG}>{t("home.anyFlag")}</Option>
        {flagOptions.map((option) => (
          <Option key={option} value={option}>
            {option}
          </Option>
        ))}
      </Select>
    </Paper>
  );
};
