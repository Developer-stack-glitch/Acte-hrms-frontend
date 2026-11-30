export const getMappedDeleteTooltip = (row) => {
    const count = Number(row?.user_count || 0);
    return count > 0
        ? `Assigned to ${count} ${count === 1 ? 'user' : 'users'} (cannot delete)`
        : false;
};
