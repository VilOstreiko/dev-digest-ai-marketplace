import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';
import styles from './SearchField.module.css';
import { SearchIcon } from './icons';

export const SEARCH_FIELD = '[data-search-field]';

interface Props {
  id: string;
  placeholder: string;
  large?: boolean;
}

export function SearchField({ id, placeholder, large = false }: Props) {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const isSearch = location.pathname === '/search';
  const query = isSearch ? (new URLSearchParams(location.search).get('q') ?? '') : '';
  const [text, setText] = useState(query);
  const isOwnChange = navigationType !== 'POP' && location.state?.typedIn === id;

  useEffect(() => {
    if (!isOwnChange) setText(query);
  }, [location.key, isOwnChange, query]);

  function openSearch(value: string) {
    const params = new URLSearchParams(isSearch ? location.search : '');
    if (value) params.set('q', value);
    else params.delete('q');
    navigate(
      { pathname: '/search', search: params.toString() },
      { replace: isSearch, state: { typedIn: id } },
    );
  }

  return (
    <form
      role="search"
      className={styles.field}
      data-large={large || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        openSearch(text);
      }}
    >
      <SearchIcon />
      <input
        type="search"
        data-search-field={id}
        aria-label="Search the catalog"
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          openSearch(event.target.value);
        }}
      />
    </form>
  );
}
