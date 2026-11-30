import React from "react";
import {
  SearchBar as EnhancedSearchBar,
  SearchBarProps as EnhancedSearchBarProps,
} from "./search/SearchBar";

export interface SearchBarProps extends EnhancedSearchBarProps {}

/**
 * Centered AI-style search bar component powered by the Phase 2
 * Smart Candidate Search architecture in @/components/search.
 */
export const SearchBar: React.FC<SearchBarProps> = (props) => {
  return <EnhancedSearchBar {...props} />;
};

export default SearchBar;
