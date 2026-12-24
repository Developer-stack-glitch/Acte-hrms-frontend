import React from "react";
import { Table } from "antd";

export default function CommonTable({
  rowKey = "id",
  columns = [],
  dataSource = [],
  loading = false,
  scroll,
  disableLocalPagination = false,
  page_number = 1,
  limit = 10,
  totalPageNumber,
  showTotal,
  onPaginationChange,
  checkBox = false,
  selectedRowKeys,
  onSelectChange,
  ...rest
}) {
  const total =
    totalPageNumber !== undefined ? Number(totalPageNumber) : dataSource.length;

  const pagination =
    total === 0 && !disableLocalPagination
      ? false
      : {
          current: Number(page_number) || 1,
          pageSize: Number(limit) || 10,
          total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          showTotal,
          onChange: (page, pageSize) => {
            if (onPaginationChange) {
              onPaginationChange({ page, limit: pageSize });
            }
          },
        };

  const rowSelection =
    checkBox === true
      ? {
          selectedRowKeys,
          onChange: onSelectChange,
        }
      : undefined;

  return (
    <div className="ot-hrms-table-wrap rounded-xl border border-slate-100 overflow-hidden bg-white">
      <Table
        rowKey={rowKey}
        columns={columns}
        dataSource={dataSource}
        loading={loading}
        scroll={scroll}
        pagination={pagination}
        rowSelection={rowSelection}
        size="middle"
        {...rest}
      />
    </div>
  );
}
