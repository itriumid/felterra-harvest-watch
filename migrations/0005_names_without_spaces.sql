-- Names from before the rule was letters and digits only could have spaces. The likeness never had any.
UPDATE players SET name = replace(name, ' ', '') WHERE name LIKE '% %';
