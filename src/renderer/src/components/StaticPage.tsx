import { Link } from "@components/Link";
import { Paper } from "@components/Paper";
import { Stack, Typography } from "@mutualzz/ui-web";
import parse, {
  domToReact,
  type DOMNode,
  type HTMLReactParserOptions
} from "html-react-parser";
import MarkdownIt from "markdown-it";
import { useMemo } from "react";

const markdown = new MarkdownIt({ html: false, typographer: true });

interface StaticPageProps {
  content: string;
}

export const StaticPage = ({ content }: StaticPageProps) => {
  const renderedContent = useMemo(() => {
    const options: HTMLReactParserOptions = {
      replace: (domNode) => {
        if (domNode.type !== "tag") return undefined;

        const children = domToReact(domNode.children as DOMNode[], options);

        switch (domNode.name) {
          case "h1":
            return (
              <Typography level="h3" mb={5}>
                {children}
              </Typography>
            );
          case "h2":
            return (
              <Typography level="h6" mt={8} mb={4}>
                {children}
              </Typography>
            );
          case "h3":
            return (
              <Typography level="body-lg" fontWeight="bold" mt={6} mb={3}>
                {children}
              </Typography>
            );
          case "p":
            return <Typography mb={4}>{children}</Typography>;
          case "ul": {
            const isNested =
              domNode.parent?.type === "tag" && domNode.parent.name === "li";
            return (
              <ul
                style={{
                  margin: isNested ? "0.5em 0 0" : "0 0 1em",
                  paddingLeft: "1.5em",
                  listStyleType: isNested ? "circle" : "disc"
                }}
              >
                {children}
              </ul>
            );
          }
          case "li": {
            const childNodes = domNode.children as DOMNode[];
            const nestedLists = childNodes.filter(
              (childNode) =>
                childNode.type === "tag" &&
                (childNode.name === "ul" || childNode.name === "ol")
            );
            const inlineNodes = childNodes.filter(
              (childNode) => !nestedLists.includes(childNode)
            );
            return (
              <li style={{ marginBottom: "0.5em" }}>
                <Typography>{domToReact(inlineNodes, options)}</Typography>
                {domToReact(nestedLists, options)}
              </li>
            );
          }
          case "a":
            return (
              <Link
                href={domNode.attribs.href}
                textColor="accent"
                underline="hover"
              >
                {children}
              </Link>
            );
          default:
            return undefined;
        }
      }
    };

    return parse(markdown.render(content), options);
  }, [content]);

  return (
    <Stack
      width="100vw"
      minHeight="90vh"
      justifyContent="center"
      alignItems="center"
      direction="column"
      py={{ xs: 4, sm: 8 }}
    >
      <Paper
        width="100%"
        maxWidth="700px"
        borderRadius={16}
        boxShadow={2}
        px={{ xs: 5, sm: 8 }}
        py={{ xs: 7, sm: 12 }}
        overflow="auto"
        direction="column"
      >
        <Stack direction="column" spacing={0}>
          {renderedContent}
        </Stack>
      </Paper>
    </Stack>
  );
};
